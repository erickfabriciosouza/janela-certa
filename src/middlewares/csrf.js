// Proteção CSRF pelo padrão "synchronizer token": o token fica na sessão
// e precisa voltar em todo formulário POST (campo oculto _csrf).

const { csrfSync } = require('csrf-sync');

const { csrfSynchronisedProtection, generateToken } = csrfSync({
  getTokenFromRequest: (req) => req.body?._csrf || req.headers['x-csrf-token'],
});

// Deixa o token disponível em todas as views como "csrfToken".
function tokenNasViews(req, res, next) {
  res.locals.csrfToken = generateToken(req);
  next();
}

module.exports = { protecaoCsrf: csrfSynchronisedProtection, tokenNasViews };
