const { DataTypes } = require('sequelize');
const sequelize = require('../config/banco');
const { culturas, fases } = require('../config/culturas');
const criterios = require('../config/criterios');

const Roca = sequelize.define(
  'Roca',
  {
    nome: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        notNull: { msg: 'Informe o nome da roça.' },
        len: { args: [2, 60], msg: 'O nome da roça precisa ter entre 2 e 60 caracteres.' },
      },
    },
    cultura: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notNull: { msg: 'Escolha uma cultura da lista.' },
        isIn: { args: [Object.keys(culturas)], msg: 'Escolha uma cultura da lista.' },
      },
    },
    fase: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        notNull: { msg: 'Escolha uma fase da lista.' },
        isIn: { args: [Object.keys(fases)], msg: 'Escolha uma fase da lista.' },
      },
    },
    areaHa: {
      type: DataTypes.FLOAT,
      allowNull: false,
      validate: {
        notNull: { msg: 'Informe a área em hectares.' },
        isFloat: { msg: 'Informe a área em hectares.' },
        min: { args: [0.01], msg: 'A área precisa ser maior que zero.' },
        max: { args: [100000], msg: 'A área parece grande demais. Confira o valor.' },
      },
    },
    latitude: {
      type: DataTypes.FLOAT,
      allowNull: false,
      validate: {
        notNull: { msg: 'Marque a localização da roça no mapa.' },
        isFloat: { msg: 'Marque a localização da roça no mapa.' },
        min: { args: [-90], msg: 'Latitude inválida.' },
        max: { args: [90], msg: 'Latitude inválida.' },
      },
    },
    longitude: {
      type: DataTypes.FLOAT,
      allowNull: false,
      validate: {
        notNull: { msg: 'Marque a localização da roça no mapa.' },
        isFloat: { msg: 'Marque a localização da roça no mapa.' },
        min: { args: [-180], msg: 'Longitude inválida.' },
        max: { args: [180], msg: 'Longitude inválida.' },
      },
    },
    // Horas sem chuva que o produto aplicado exige depois da pulverização.
    horasSemChuva: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: criterios.chuva.horasSemChuvaPadrao,
      validate: {
        notNull: { msg: 'Informe as horas sem chuva exigidas pelo produto.' },
        isInt: { msg: 'Informe as horas sem chuva como número inteiro.' },
        min: { args: [1], msg: 'As horas sem chuva vão de 1 a 24.' },
        max: { args: [24], msg: 'As horas sem chuva vão de 1 a 24.' },
      },
    },
  },
  { tableName: 'rocas' }
);

// Campos que o formulário pode alterar. Qualquer outro campo enviado é ignorado,
// o que impede, por exemplo, alguém de trocar o dono da roça pelo formulário.
Roca.CAMPOS_EDITAVEIS = ['nome', 'cultura', 'fase', 'areaHa', 'latitude', 'longitude', 'horasSemChuva'];

Roca.dadosDoFormulario = function dadosDoFormulario(corpo) {
  const numero = (valor) => (valor === '' || valor === undefined ? null : Number(String(valor).replace(',', '.')));
  return {
    nome: String(corpo.nome || '').trim(),
    cultura: corpo.cultura,
    fase: corpo.fase,
    areaHa: numero(corpo.areaHa),
    latitude: numero(corpo.latitude),
    longitude: numero(corpo.longitude),
    horasSemChuva: numero(corpo.horasSemChuva),
  };
};

module.exports = Roca;
