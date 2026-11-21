const { Roca } = require('../models');
const criterios = require('../config/criterios');
const { salvarERedirecionar, mensagensDeValidacao } = require('./ajudantes');

// Busca a roça pelo id E pelo dono. Se o produtor digitar o id de uma roça
// de outra pessoa na URL, a busca não encontra nada e ele recebe 404.
async function buscarRocaDoProdutor(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return null;
  return Roca.findOne({ where: { id, produtorId: req.session.produtor.id } });
}
exports.buscarRocaDoProdutor = buscarRocaDoProdutor;

function renderizarFormulario(res, { roca, dados, erros = [], status = 200 }) {
  return res.status(status).render('rocas/formulario', {
    titulo: roca ? `Editar ${roca.nome}` : 'Nova roça',
    roca,
    dados,
    erros,
    usarMapa: true,
  });
}

exports.nova = (req, res) => {
  renderizarFormulario(res, {
    roca: null,
    dados: { fase: 'inicial', horasSemChuva: criterios.chuva.horasSemChuvaPadrao },
  });
};

exports.criar = async (req, res) => {
  const dados = Roca.dadosDoFormulario(req.body);
  try {
    const roca = await Roca.create({ ...dados, produtorId: req.session.produtor.id });
    req.flash('sucesso', `Roça "${roca.nome}" cadastrada.`);
    return salvarERedirecionar(req, res, `/rocas/${roca.id}`);
  } catch (erro) {
    const mensagens = mensagensDeValidacao(erro);
    if (!mensagens) throw erro;
    return renderizarFormulario(res, { roca: null, dados, erros: mensagens, status: 422 });
  }
};

exports.editar = async (req, res, next) => {
  const roca = await buscarRocaDoProdutor(req);
  if (!roca) return next(); // cai no 404
  return renderizarFormulario(res, { roca, dados: roca.get({ plain: true }) });
};

exports.atualizar = async (req, res, next) => {
  const roca = await buscarRocaDoProdutor(req);
  if (!roca) return next();

  const dados = Roca.dadosDoFormulario(req.body);
  try {
    await roca.update(dados, { fields: Roca.CAMPOS_EDITAVEIS });
    req.flash('sucesso', 'Roça atualizada.');
    return salvarERedirecionar(req, res, `/rocas/${roca.id}`);
  } catch (erro) {
    const mensagens = mensagensDeValidacao(erro);
    if (!mensagens) throw erro;
    return renderizarFormulario(res, { roca, dados, erros: mensagens, status: 422 });
  }
};

exports.excluir = async (req, res, next) => {
  const roca = await buscarRocaDoProdutor(req);
  if (!roca) return next();

  await roca.destroy();
  req.flash('sucesso', `Roça "${roca.nome}" excluída.`);
  return salvarERedirecionar(req, res, '/');
};
