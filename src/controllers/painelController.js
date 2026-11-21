const { buscarRocaDoProdutor } = require('./rocaController');
const { analisarRoca } = require('../services/previsaoRocaService');

const HORAS_NO_GRAFICO = 72; // próximos 3 dias

exports.painel = async (req, res, next) => {
  const roca = await buscarRocaDoProdutor(req);
  if (!roca) return next();

  const analise = await analisarRoca(roca);
  return res.render('painel', { titulo: roca.nome, roca, analise, usarGrafico: !analise.erro });
};

// Dados do gráfico, consumidos pelo public/js/graficos.js.
exports.previsaoApi = async (req, res) => {
  const roca = await buscarRocaDoProdutor(req);
  if (!roca) return res.status(404).json({ erro: 'Roça não encontrada.' });

  const analise = await analisarRoca(roca);
  if (analise.erro) return res.status(503).json({ erro: analise.erro });

  const horas = analise.pulverizacao.horas.slice(0, HORAS_NO_GRAFICO).map((hora) => ({
    tempo: hora.tempo,
    vento: hora.vento,
    rajada: hora.rajada,
    umidade: hora.umidade,
    temperatura: hora.temperatura,
    precipitacao: hora.precipitacao,
    classe: hora.classe,
    motivos: hora.motivos,
  }));

  return res.json({ horas, atualizadoEm: analise.atualizadoEm, simulado: analise.simulado });
};
