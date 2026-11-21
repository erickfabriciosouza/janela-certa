// Conexão com o banco via Sequelize.
// Com DATABASE_URL definida, usa PostgreSQL (produção). Sem ela, usa um arquivo SQLite local.

const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');

function criarConexao() {
  if (process.env.DATABASE_URL) {
    const usarSsl = process.env.NODE_ENV === 'production';
    return new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: usarSsl ? { ssl: { require: true, rejectUnauthorized: false } } : {},
    });
  }

  const pasta = path.join(__dirname, '..', '..', 'dados');
  fs.mkdirSync(pasta, { recursive: true });
  return new Sequelize({
    dialect: 'sqlite',
    storage: path.join(pasta, 'janela-certa.sqlite'),
    logging: false,
  });
}

module.exports = criarConexao();
