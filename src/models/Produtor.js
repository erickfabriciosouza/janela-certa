const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/banco');

const Produtor = sequelize.define(
  'Produtor',
  {
    nome: {
      type: DataTypes.STRING(80),
      allowNull: false,
      validate: {
        notNull: { msg: 'Informe seu nome.' },
        len: { args: [2, 80], msg: 'O nome precisa ter entre 2 e 80 caracteres.' },
      },
    },
    email: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: { msg: 'Já existe uma conta com este e-mail.' },
      validate: {
        notNull: { msg: 'Informe seu e-mail.' },
        isEmail: { msg: 'Informe um e-mail válido.' },
      },
      set(valor) {
        this.setDataValue('email', String(valor || '').trim().toLowerCase());
      },
    },
    senhaHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    receberAlerta: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    horaAlerta: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 18,
      validate: {
        min: { args: [0], msg: 'Escolha um horário entre 0h e 23h.' },
        max: { args: [23], msg: 'Escolha um horário entre 0h e 23h.' },
      },
    },
  },
  { tableName: 'produtores' }
);

const TAMANHO_MINIMO_SENHA = 8;

// A senha nunca é salva: guardamos só o hash gerado pelo bcrypt.
Produtor.validarSenha = function validarSenha(senha) {
  if (typeof senha !== 'string' || senha.length < TAMANHO_MINIMO_SENHA) {
    return `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
  }
  if (senha.length > 72) return 'A senha pode ter no máximo 72 caracteres.'; // limite do bcrypt
  return null;
};

Produtor.gerarHash = (senha) => bcrypt.hash(senha, 10);

Produtor.prototype.conferirSenha = function conferirSenha(senha) {
  return bcrypt.compare(String(senha || ''), this.senhaHash);
};

module.exports = Produtor;
