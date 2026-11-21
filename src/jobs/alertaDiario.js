// Job agendado com node-cron: roda no minuto 0 de cada hora e envia o alerta
// para os produtores que escolheram aquele horário.

const cron = require('node-cron');
const { processarAlertasDaHora } = require('../services/alertaService');

function iniciarAlertaDiario() {
  if (process.env.ALERTAS_ATIVOS !== 'true') {
    console.log('Alertas por e-mail desligados (ALERTAS_ATIVOS diferente de true).');
    return null;
  }

  const fuso = process.env.FUSO_HORARIO || 'America/Bahia';
  const tarefa = cron.schedule(
    '0 * * * *',
    async () => {
      try {
        const resumo = await processarAlertasDaHora();
        console.log(`[alertas] ${resumo.hora}h: ${resumo.enviados} enviado(s), ${resumo.ignorados} ignorado(s), ${resumo.erros} erro(s)`);
      } catch (erro) {
        console.error('[alertas] Falha ao processar os alertas:', erro);
      }
    },
    { timezone: fuso }
  );

  console.log(`Alertas por e-mail ativos (todo início de hora, fuso ${fuso}).`);
  return tarefa;
}

module.exports = { iniciarAlertaDiario };
