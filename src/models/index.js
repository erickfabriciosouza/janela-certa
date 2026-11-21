// Reúne os models e define os relacionamentos entre eles.

const sequelize = require('../config/banco');
const Produtor = require('./Produtor');
const Roca = require('./Roca');
const LogAlerta = require('./LogAlerta');

Produtor.hasMany(Roca, { as: 'rocas', foreignKey: { name: 'produtorId', allowNull: false }, onDelete: 'CASCADE' });
Roca.belongsTo(Produtor, { as: 'produtor', foreignKey: { name: 'produtorId', allowNull: false } });

Produtor.hasMany(LogAlerta, { as: 'logs', foreignKey: { name: 'produtorId', allowNull: false }, onDelete: 'CASCADE' });
LogAlerta.belongsTo(Produtor, { foreignKey: { name: 'produtorId', allowNull: false } });

module.exports = { sequelize, Produtor, Roca, LogAlerta };
