const { DataTypes } = require('sequelize');
const sequelize = require('../config/banco');

// Um registro por produtor por dia. O índice único garante que o alerta
// não seja enviado duas vezes no mesmo dia, mesmo se o servidor reiniciar.
const LogAlerta = sequelize.define(
  'LogAlerta',
  {
    data: { type: DataTypes.DATEONLY, allowNull: false },
    status: {
      type: DataTypes.STRING(10),
      allowNull: false,
      validate: { isIn: [['enviado', 'erro']] },
    },
    erro: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: 'logs_alerta',
    indexes: [{ unique: true, fields: ['produtorId', 'data'] }],
  }
);

module.exports = LogAlerta;
