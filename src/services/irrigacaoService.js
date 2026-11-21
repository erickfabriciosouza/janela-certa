// Regras para estimar a necessidade de irrigação, pelo método do coeficiente
// de cultura da FAO-56: ETc = ET0 x Kc. Funções puras, testadas com Jest.

const criteriosPadrao = require('../config/criterios');
const { culturas: culturasPadrao, fases } = require('../config/culturas');

const LITROS_POR_HECTARE_POR_MM = 10000; // 1 mm de lâmina = 10.000 L em 1 ha

function arredondar(valor, casas = 1) {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

function estaVazio(valor) {
  return valor === null || valor === undefined || Number.isNaN(valor);
}

// Devolve o Kc da cultura na fase. Retorna null quando a cultura existe,
// mas não tem coeficiente de referência (caso do maracujá).
function obterKc(culturaId, fase, culturas = culturasPadrao) {
  const cultura = culturas[culturaId];
  if (!cultura) throw new Error(`Cultura desconhecida: ${culturaId}`);
  if (!Object.hasOwn(fases, fase)) throw new Error(`Fase desconhecida: ${fase}`);
  if (!cultura.kc) return null;
  return cultura.kc[fase];
}

function calcularDia({ data, et0, precipitacao }, kc, criterios = criteriosPadrao) {
  const fator = criterios.irrigacao.fatorChuvaEfetiva;
  const chuvaPrevista = estaVazio(precipitacao) ? null : precipitacao;

  if (estaVazio(et0) || estaVazio(kc)) {
    return {
      data,
      et0: estaVazio(et0) ? null : arredondar(et0),
      etc: null,
      chuvaPrevista,
      chuvaEfetiva: null,
      necessidadeMm: null,
      necessidadeLitrosHa: null,
      dadosIncompletos: true,
    };
  }

  const etc = et0 * kc;
  // Sem previsão de chuva, consideramos zero: é a hipótese mais segura para a cultura.
  const chuvaEfetiva = (chuvaPrevista ?? 0) * fator;
  const necessidadeMm = Math.max(etc - chuvaEfetiva, 0);

  return {
    data,
    et0: arredondar(et0),
    etc: arredondar(etc),
    chuvaPrevista,
    chuvaEfetiva: arredondar(chuvaEfetiva),
    necessidadeMm: arredondar(necessidadeMm),
    necessidadeLitrosHa: Math.round(necessidadeMm * LITROS_POR_HECTARE_POR_MM),
    dadosIncompletos: chuvaPrevista === null,
  };
}

// Recebe o bloco "daily" da Open-Meteo e devolve a necessidade de cada dia e o total.
function calcularIrrigacao(daily, culturaId, fase, areaHa, criterios = criteriosPadrao) {
  const kc = obterKc(culturaId, fase);
  const datas = daily && Array.isArray(daily.time) ? daily.time : [];

  const dias = datas.map((data, i) =>
    calcularDia(
      {
        data,
        et0: daily.et0_fao_evapotranspiration?.[i],
        precipitacao: daily.precipitation_sum?.[i],
      },
      kc,
      criterios
    )
  );

  const diasValidos = dias.filter((dia) => dia.necessidadeMm !== null);
  const totalMm = arredondar(diasValidos.reduce((soma, dia) => soma + dia.necessidadeMm, 0));

  return {
    kc,
    semReferencia: kc === null,
    dias,
    totalMm,
    totalLitrosHa: Math.round(totalMm * LITROS_POR_HECTARE_POR_MM),
    totalLitrosArea: Math.round(totalMm * LITROS_POR_HECTARE_POR_MM * (Number(areaHa) || 0)),
  };
}

module.exports = { obterKc, calcularDia, calcularIrrigacao, LITROS_POR_HECTARE_POR_MM };
