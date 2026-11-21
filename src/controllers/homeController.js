const { Roca } = require('../models');
const { analisarRoca } = require('../services/previsaoRocaService');

// Visitante vê a apresentação do projeto; produtor logado vê o resumo das roças.
exports.index = async (req, res) => {
  if (!req.session.produtor) return res.render('index', { titulo: 'Início', resumos: null });

  const rocas = await Roca.findAll({
    where: { produtorId: req.session.produtor.id },
    order: [['nome', 'ASC']],
  });
  const resumos = await Promise.all(rocas.map(async (roca) => ({ roca, analise: await analisarRoca(roca) })));

  return res.render('index', { titulo: 'Minhas roças', resumos });
};

exports.sobre = (req, res) => {
  res.render('sobre', { titulo: 'Sobre' });
};
