const { Produtor } = require('../models');
const { salvarERedirecionar } = require('./ajudantes');

exports.formulario = (req, res) => {
  res.render('login', { titulo: 'Entrar', email: '' });
};

exports.entrar = async (req, res, next) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const produtor = email ? await Produtor.findOne({ where: { email } }) : null;
  const senhaCorreta = produtor ? await produtor.conferirSenha(req.body.senha) : false;

  // A mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
  if (!senhaCorreta) {
    res.locals.mensagens.erro.push('E-mail ou senha incorretos.');
    return res.status(401).render('login', { titulo: 'Entrar', email });
  }

  return req.session.regenerate((erro) => {
    if (erro) return next(erro);
    req.session.produtor = { id: produtor.id, nome: produtor.nome, email: produtor.email };
    req.flash('sucesso', `Bem-vindo de volta, ${produtor.nome}!`);
    salvarERedirecionar(req, res, '/');
  });
};

exports.sair = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('janela.sid');
    res.redirect('/login');
  });
};
