// Regras de decisão para pulverização.
// Todas as funções são puras: recebem dados e devolvem um resultado,
// sem acessar banco nem API. Isso permite testá-las com Jest.

const criteriosPadrao = require('../config/criterios');

const CLASSES = {
  IDEAL: 'IDEAL',
  ATENCAO: 'ATENÇÃO',
  IMPROPRIA: 'IMPRÓPRIA',
};

const PESO = { [CLASSES.IDEAL]: 0, [CLASSES.ATENCAO]: 1, [CLASSES.IMPROPRIA]: 2 };

function estaVazio(valor) {
  return valor === null || valor === undefined || Number.isNaN(valor);
}

// Transforma o bloco "hourly" da Open-Meteo (um array por variável)
// em uma lista de objetos, um por hora.
function montarHoras(hourly) {
  if (!hourly || !Array.isArray(hourly.time)) return [];

  return hourly.time.map((tempo, i) => ({
    tempo,
    temperatura: valorOuNulo(hourly.temperature_2m, i),
    umidade: valorOuNulo(hourly.relative_humidity_2m, i),
    precipitacao: valorOuNulo(hourly.precipitation, i),
    probabilidadeChuva: valorOuNulo(hourly.precipitation_probability, i),
    vento: valorOuNulo(hourly.wind_speed_10m, i),
    rajada: valorOuNulo(hourly.wind_gusts_10m, i),
  }));
}

function valorOuNulo(lista, i) {
  if (!Array.isArray(lista)) return null;
  const valor = lista[i];
  return estaVazio(valor) ? null : valor;
}

function avaliarVento(hora, criterios) {
  const { vento, rajada } = hora;
  const regra = criterios.vento;

  if (estaVazio(vento)) return [CLASSES.ATENCAO, 'velocidade do vento indisponível'];
  if (!estaVazio(rajada) && rajada > regra.rajadaMaxima) {
    return [CLASSES.IMPROPRIA, `rajadas acima de ${regra.rajadaMaxima} km/h`];
  }
  if (vento > regra.maximoAceitavel) {
    return [CLASSES.IMPROPRIA, `vento acima de ${regra.maximoAceitavel} km/h`];
  }
  if (vento > regra.maximoIdeal) return [CLASSES.ATENCAO, `vento acima de ${regra.maximoIdeal} km/h`];
  if (vento < regra.minimoIdeal) {
    return [CLASSES.ATENCAO, `vento abaixo de ${regra.minimoIdeal} km/h (risco de inversão térmica)`];
  }
  return [CLASSES.IDEAL, null];
}

function avaliarTemperatura(hora, criterios) {
  const { temperatura } = hora;
  const regra = criterios.temperatura;

  if (estaVazio(temperatura)) return [CLASSES.ATENCAO, 'temperatura indisponível'];
  if (temperatura > regra.maximaIdeal) {
    return [CLASSES.IMPROPRIA, `temperatura acima de ${regra.maximaIdeal} °C`];
  }
  return [CLASSES.IDEAL, null];
}

function avaliarUmidade(hora, criterios) {
  const { umidade } = hora;
  const regra = criterios.umidade;

  if (estaVazio(umidade)) return [CLASSES.ATENCAO, 'umidade indisponível'];
  if (umidade < regra.minimaAceitavel) {
    return [CLASSES.IMPROPRIA, `umidade abaixo de ${regra.minimaAceitavel}%`];
  }
  if (umidade < regra.minimaIdeal) return [CLASSES.ATENCAO, `umidade abaixo de ${regra.minimaIdeal}%`];
  return [CLASSES.IDEAL, null];
}

// Olha a hora atual e as próximas N horas. Se chover em qualquer uma delas,
// o produto pode ser lavado antes de agir.
function avaliarChuva(horas, indice, horasSemChuva, criterios) {
  const limiteProbabilidade = criterios.chuva.probabilidadeMaxima;
  const trecho = horas.slice(indice, indice + horasSemChuva + 1);

  for (let deslocamento = 0; deslocamento < trecho.length; deslocamento++) {
    const hora = trecho[deslocamento];
    const quando = deslocamento === 0 ? 'nesta hora' : `em ${deslocamento} h`;

    if (!estaVazio(hora.precipitacao) && hora.precipitacao > 0) {
      return [CLASSES.IMPROPRIA, `chuva prevista ${quando}`];
    }
    // A probabilidade nula é ignorada: a Open-Meteo nem sempre a fornece.
    if (!estaVazio(hora.probabilidadeChuva) && hora.probabilidadeChuva > limiteProbabilidade) {
      return [CLASSES.IMPROPRIA, `probabilidade de chuva acima de ${limiteProbabilidade}% ${quando}`];
    }
  }

  if (trecho.some((hora) => estaVazio(hora.precipitacao))) {
    return [CLASSES.ATENCAO, 'previsão de chuva indisponível para parte do período'];
  }
  if (trecho.length < horasSemChuva + 1) {
    return [CLASSES.ATENCAO, `previsão não cobre as ${horasSemChuva} h seguintes`];
  }
  return [CLASSES.IDEAL, null];
}

// Classifica a hora de índice "indice". A classe final é a pior entre os critérios.
function classificarHora(horas, indice, horasSemChuva, criterios = criteriosPadrao) {
  const hora = horas[indice];
  const avaliacoes = [
    avaliarVento(hora, criterios),
    avaliarTemperatura(hora, criterios),
    avaliarUmidade(hora, criterios),
    avaliarChuva(horas, indice, horasSemChuva, criterios),
  ];

  let classe = CLASSES.IDEAL;
  const motivos = [];

  for (const [classeCriterio, motivo] of avaliacoes) {
    if (PESO[classeCriterio] > PESO[classe]) classe = classeCriterio;
    if (motivo) motivos.push(motivo);
  }

  return { ...hora, classe, motivos };
}

function classificarHoras(horas, horasSemChuva, criterios = criteriosPadrao) {
  const horasExigidas = horasSemChuva ?? criterios.chuva.horasSemChuvaPadrao;
  return horas.map((_, indice) => classificarHora(horas, indice, horasExigidas, criterios));
}

// Soma uma hora a um horário no formato "AAAA-MM-DDTHH:MM" sem mudar o fuso.
function somarUmaHora(tempo) {
  const data = new Date(`${tempo}:00Z`);
  data.setUTCHours(data.getUTCHours() + 1);
  return data.toISOString().slice(0, 16);
}

// Agrupa horas IDEAIS consecutivas em janelas. Uma janela das 06h às 09h
// cobre as horas 06, 07 e 08 (o fim é o horário em que ela termina).
function agruparJanelas(horasClassificadas, criterios = criteriosPadrao) {
  const janelas = [];
  let atual = null;

  for (const hora of horasClassificadas) {
    if (hora.classe === CLASSES.IDEAL) {
      if (!atual) atual = { inicio: hora.tempo, horas: [] };
      atual.horas.push(hora);
    } else if (atual) {
      janelas.push(atual);
      atual = null;
    }
  }
  if (atual) janelas.push(atual);

  return janelas
    .filter((janela) => janela.horas.length >= criterios.janelas.duracaoMinimaHoras)
    .map((janela) => ({
      inicio: janela.inicio,
      fim: somarUmaHora(janela.horas[janela.horas.length - 1].tempo),
      duracaoHoras: janela.horas.length,
    }));
}

// As melhores janelas são as mais longas; em caso de empate, a mais próxima vem primeiro.
// O resultado volta em ordem cronológica, que é como o produtor planeja.
function melhoresJanelas(janelas, criterios = criteriosPadrao) {
  return [...janelas]
    .sort((a, b) => b.duracaoHoras - a.duracaoHoras || a.inicio.localeCompare(b.inicio))
    .slice(0, criterios.janelas.quantidadeMelhores)
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
}

// Junta tudo: recebe o "hourly" da API e o horário local atual da roça
// e devolve as horas classificadas e as janelas a partir de agora.
function analisarPulverizacao(hourly, agoraLocal, horasSemChuva, criterios = criteriosPadrao) {
  const horas = montarHoras(hourly);
  const classificadas = classificarHoras(horas, horasSemChuva, criterios);
  const futuras = classificadas.filter((hora) => hora.tempo >= agoraLocal);
  const janelas = agruparJanelas(futuras, criterios);

  return {
    horas: futuras,
    janelas,
    melhores: melhoresJanelas(janelas, criterios),
    proxima: janelas[0] || null,
  };
}

module.exports = {
  CLASSES,
  montarHoras,
  classificarHora,
  classificarHoras,
  agruparJanelas,
  melhoresJanelas,
  analisarPulverizacao,
};
