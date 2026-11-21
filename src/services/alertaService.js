// Monta e envia o alerta diário: para cada roça do produtor, as janelas de
// pulverização do dia seguinte e a irrigação recomendada.

const { Produtor, Roca, LogAlerta } = require('../models');
const { analisarRoca } = require('./previsaoRocaService');
const { enviarEmail } = require('./emailService');
const { culturas } = require('../config/culturas');
const { dataNoFuso, horaNoFuso, formatarDia } = require('./tempoUtil');

function fusoHorario() {
  return process.env.FUSO_HORARIO || 'America/Bahia';
}

// Nomes de roça são digitados pelo usuário, então precisam ser escapados no HTML.
function escaparHtml(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function formatarNumero(valor, casas = 1) {
  return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

// Resume uma roça para o dia seguinte. Devolve linhas de texto simples.
function resumirRoca(roca, analise) {
  const linhas = [];
  if (analise.erro) return [`Previsão indisponível: ${analise.erro}`];

  const janelasAmanha = analise.pulverizacao.janelas.filter((janela) => janela.inicio.startsWith(analise.amanha));
  if (janelasAmanha.length) {
    linhas.push(`Pulverização: ${janelasAmanha.map((j) => j.descricao.replace('Amanhã, ', '')).join('; ')}`);
  } else {
    linhas.push('Pulverização: nenhuma janela ideal amanhã.');
  }

  const dia = analise.irrigacao.dias.find((d) => d.data === analise.amanha);
  if (analise.irrigacao.semReferencia) {
    linhas.push('Irrigação: sem coeficiente de referência (FAO-56) para esta cultura.');
  } else if (!dia || dia.necessidadeMm === null) {
    linhas.push('Irrigação: dados de evapotranspiração indisponíveis.');
  } else {
    const litrosArea = Math.round(dia.necessidadeLitrosHa * roca.areaHa);
    linhas.push(
      `Irrigação: ${formatarNumero(dia.necessidadeMm)} mm (${litrosArea.toLocaleString('pt-BR')} L em ${formatarNumero(roca.areaHa, 2)} ha)`
    );
  }
  return linhas;
}

function montarConteudo(produtor, resumos, amanha) {
  const titulo = `Previsão para amanhã (${amanha ? formatarDia(amanha) : ''})`;

  const texto = [
    `Olá, ${produtor.nome}!`,
    '',
    titulo,
    '',
    ...resumos.flatMap(({ roca, linhas }) => [
      `${roca.nome} (${culturas[roca.cultura].nome})`,
      ...linhas.map((l) => `  - ${l}`),
      '',
    ]),
    'Estimativas de referência com dados da Open-Meteo. Não substituem a orientação de um agrônomo.',
  ].join('\n');

  const html = `
  <div style="font-family: Arial, sans-serif; color: #1f2a1f; max-width: 560px;">
    <h2 style="color: #2f6b2f;">Janela Certa</h2>
    <p>Olá, ${escaparHtml(produtor.nome)}!</p>
    <h3>${escaparHtml(titulo)}</h3>
    ${resumos
      .map(
        ({ roca, linhas }) => `
      <div style="border: 1px solid #d7dfd2; border-radius: 8px; padding: 12px; margin-bottom: 12px;">
        <strong>${escaparHtml(roca.nome)}</strong> (${escaparHtml(culturas[roca.cultura].nome)})
        <ul>${linhas.map((l) => `<li>${escaparHtml(l)}</li>`).join('')}</ul>
      </div>`
      )
      .join('')}
    <p style="font-size: 12px; color: #5b665b;">Estimativas de referência com dados da Open-Meteo.
    Não substituem a orientação de um agrônomo.</p>
  </div>`;

  return { assunto: `Janela Certa: ${titulo}`, texto, html };
}

async function montarAlerta(produtor) {
  const rocas = await Roca.findAll({ where: { produtorId: produtor.id }, order: [['nome', 'ASC']] });
  const resumos = [];
  let amanha = null;

  for (const roca of rocas) {
    const analise = await analisarRoca(roca);
    amanha = amanha || analise.amanha;
    resumos.push({ roca, linhas: resumirRoca(roca, analise) });
  }
  return { rocas, conteudo: montarConteudo(produtor, resumos, amanha) };
}

// Envia o alerta de um produtor. No envio de teste, não registra no log
// (para não bloquear o alerta do dia).
async function enviarAlerta(produtor, { teste = false } = {}) {
  const { rocas, conteudo } = await montarAlerta(produtor);
  if (!rocas.length) return { enviado: false, motivo: 'Cadastre uma roça para receber o alerta.' };

  const resultado = await enviarEmail({ para: produtor.email, ...conteudo, assunto: teste ? `[Teste] ${conteudo.assunto}` : conteudo.assunto });
  return { enviado: true, ...resultado };
}

async function jaEnviadoHoje(produtorId, data) {
  const log = await LogAlerta.findOne({ where: { produtorId, data, status: 'enviado' } });
  return Boolean(log);
}

async function registrarEnvio(produtorId, data, status, erro = null) {
  const existente = await LogAlerta.findOne({ where: { produtorId, data } });
  if (existente) return existente.update({ status, erro });
  return LogAlerta.create({ produtorId, data, status, erro });
}

// Chamado pelo job a cada hora: envia para quem escolheu este horário
// e ainda não recebeu o alerta hoje.
async function processarAlertasDaHora(agora = new Date()) {
  const fuso = fusoHorario();
  const hoje = dataNoFuso(fuso, agora);
  const hora = horaNoFuso(fuso, agora);

  const produtores = await Produtor.findAll({ where: { receberAlerta: true, horaAlerta: hora } });
  const resumo = { hora, enviados: 0, ignorados: 0, erros: 0 };

  for (const produtor of produtores) {
    if (await jaEnviadoHoje(produtor.id, hoje)) {
      resumo.ignorados++;
      continue;
    }
    try {
      const resultado = await enviarAlerta(produtor);
      if (!resultado.enviado) {
        resumo.ignorados++;
        continue;
      }
      await registrarEnvio(produtor.id, hoje, 'enviado');
      resumo.enviados++;
    } catch (erro) {
      await registrarEnvio(produtor.id, hoje, 'erro', erro.message);
      resumo.erros++;
    }
  }
  return resumo;
}

module.exports = { enviarAlerta, processarAlertasDaHora, montarConteudo, escaparHtml };
