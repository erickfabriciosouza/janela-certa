// Junta a previsão da Open-Meteo com as regras de pulverização e irrigação
// para uma roça. É o que o painel, o dashboard e o e-mail consomem.

const { obterPrevisao, ErroPrevisao } = require('./openMeteoService');
const { analisarPulverizacao } = require('./pulverizacaoService');
const { calcularIrrigacao } = require('./irrigacaoService');
const { agoraLocal, hojeLocal, somarDias, descreverJanela } = require('./tempoUtil');

async function analisarRoca(roca) {
  try {
    const { dados, atualizadoEm, simulado } = await obterPrevisao(roca.latitude, roca.longitude);
    const deslocamento = dados.utc_offset_seconds || 0;
    const agora = agoraLocal(deslocamento);
    const hoje = hojeLocal(deslocamento);

    const pulverizacao = analisarPulverizacao(dados.hourly, agora, roca.horasSemChuva);
    const irrigacao = calcularIrrigacao(dados.daily, roca.cultura, roca.fase, roca.areaHa);

    const descrever = (janela) => ({ ...janela, descricao: descreverJanela(janela, hoje) });

    return {
      erro: null,
      atualizadoEm,
      simulado,
      hoje,
      amanha: somarDias(hoje, 1),
      condicaoAgora: pulverizacao.horas[0] || null,
      pulverizacao: {
        ...pulverizacao,
        proxima: pulverizacao.proxima ? descrever(pulverizacao.proxima) : null,
        melhores: pulverizacao.melhores.map(descrever),
        janelas: pulverizacao.janelas.map(descrever),
      },
      irrigacao,
      irrigacaoHoje: irrigacao.dias.find((dia) => dia.data === hoje) || null,
    };
  } catch (erro) {
    if (erro instanceof ErroPrevisao) return { erro: erro.message };
    throw erro;
  }
}

module.exports = { analisarRoca };
