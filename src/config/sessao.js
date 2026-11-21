// Sessão guardada no banco (tabela "sessoes"), para o login sobreviver a reinícios do servidor.

const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const sequelize = require('./banco');

const store = new SequelizeStore({
  db: sequelize,
  tableName: 'sessoes',
  checkExpirationInterval: 15 * 60 * 1000,
  expiration: 7 * 24 * 60 * 60 * 1000,
});

function criarSessao() {
  if (!process.env.SESSION_SECRET) {
    throw new Error('Defina SESSION_SECRET no arquivo .env antes de iniciar o servidor.');
  }

  return session({
    name: 'janela.sid',
    secret: process.env.SESSION_SECRET,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  });
}

module.exports = { criarSessao, store };
