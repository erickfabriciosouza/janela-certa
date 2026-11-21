// Cria as tabelas e um produtor de demonstração com duas roças no Recôncavo Baiano.
// Uso: npm run seed

require('dotenv').config({ quiet: true });

const { sequelize, Produtor, Roca } = require('../models');
const { store } = require('../config/sessao');

async function semear() {
  await sequelize.sync();
  await store.sync();

  const email = (process.env.DEMO_EMAIL || 'demo@janelacerta.dev').toLowerCase();
  const senha = process.env.DEMO_SENHA || 'demonstracao123';

  const [produtor, criado] = await Produtor.findOrCreate({
    where: { email },
    defaults: { nome: 'Produtor Demonstração', senhaHash: await Produtor.gerarHash(senha) },
  });

  if (!criado) {
    console.log(`O produtor de demonstração (${email}) já existe. Nada foi alterado.`);
    return;
  }

  await Roca.bulkCreate([
    {
      nome: 'Mandiocal do Sítio',
      cultura: 'mandioca',
      fase: 'intermediaria',
      areaHa: 2,
      latitude: -12.6702,
      longitude: -39.1018, // Cruz das Almas, BA
      horasSemChuva: 4,
      produtorId: produtor.id,
    },
    {
      nome: 'Pomar de Laranja',
      cultura: 'laranja',
      fase: 'intermediaria',
      areaHa: 3.5,
      latitude: -12.6004,
      longitude: -39.0412, // Governador Mangabeira, BA
      horasSemChuva: 6,
      produtorId: produtor.id,
    },
  ]);

  console.log('Dados de demonstração criados.');
  console.log(`Entre com: ${email} / ${senha}`);
}

semear()
  .catch((erro) => {
    console.error('Falha no seed:', erro);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
