// Bloqueia rotas que exigem login.
function exigirLogin(req, res, next) {
  if (req.session.produtor) return next();
  if (req.originalUrl.startsWith('/api/')) return res.status(401).json({ erro: 'Sessão expirada. Entre novamente.' });

  req.flash('erro', 'Entre na sua conta para continuar.');
  return req.session.save(() => res.redirect('/login'));
}

// Impede que quem já está logado veja as telas de login e cadastro.
function apenasVisitante(req, res, next) {
  if (req.session.produtor) return res.redirect('/');
  return next();
}

module.exports = { exigirLogin, apenasVisitante };
