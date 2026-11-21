const { Produtor } = require('../models');
const { enviarAlerta } = require('../services/alertaService');
const { smtpConfigurado } = require('../services/emailService');
const { salvarERedirecionar, mensagensDeValidacao } = require('./ajudantes');

async function produtorLogado(req) {
  return Produtor.findByPk(req.session.produtor.id);
}

exports.perfil = async (req, res) => {
  const produtor = await produtorLogado(req);
  res.render('perfil', { titulo: 'Perfil', dados: produtor.get({ plain: true }), erros: [], smtp: smtpConfigurado() });
};

exports.atualizar = async (req, res) => {
  const produtor = await produtorLogado(req);
  const dados = {
    nome: String(req.body.nome || '').trim(),
    receberAlerta: req.body.receberAlerta === 'on',
    horaAlerta: Number(req.body.horaAlerta),
  };

  try {
    await produtor.update(dados, { fields: ['nome', 'receberAlerta', 'horaAlerta'] });
    req.session.produtor.nome = produtor.nome;
    req.flash('sucesso', 'Preferências salvas.');
    return salvarERedirecionar(req, res, '/perfil');
  } catch (erro) {
    const mensagens = mensagensDeValidacao(erro);
    if (!mensagens) throw erro;
    return res.status(422).render('perfil', {
      titulo: 'Perfil',
      dados: { ...produtor.get({ plain: true }), ...dados },
      erros: mensagens,
      smtp: smtpConfigurado(),
    });
  }
};

exports.alertaTeste = async (req, res) => {
  const produtor = await produtorLogado(req);
  try {
    const resultado = await enviarAlerta(produtor, { teste: true });
    if (!resultado.enviado) req.flash('erro', resultado.motivo);
    else if (resultado.enviadoDeVerdade) req.flash('sucesso', `Alerta de teste enviado para ${produtor.email}.`);
    else req.flash('sucesso', 'SMTP não configurado: o alerta de teste foi mostrado no console do servidor.');
  } catch (erro) {
    console.error('[alerta de teste]', erro);
    req.flash('erro', 'Não foi possível enviar o alerta de teste. Confira a configuração de SMTP no .env.');
  }
  return salvarERedirecionar(req, res, '/perfil');
};
