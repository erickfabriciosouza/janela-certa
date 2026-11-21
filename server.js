require('dotenv').config({ quiet: true });

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const flash = require('./src/middlewares/flash');

const { sequelize } = require('./src/models');
const { criarSessao, store } = require('./src/config/sessao');
const { protecaoCsrf, tokenNasViews } = require('./src/middlewares/csrf');
const variaveisGlobais = require('./src/middlewares/variaveisGlobais');
const { paginaNaoEncontrada, tratarErros } = require('./src/middlewares/erros');
const { iniciarAlertaDiario } = require('./src/jobs/alertaDiario');
const rotas = require('./routes');

const app = express();

// Em hospedagens como Render e Railway o app fica atrás de um proxy HTTPS.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.set('views', path.join(__dirname, 'src', 'views'));
app.set('view engine', 'ejs');

// Content-Security-Policy: só o próprio site e os CDNs que usamos.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://unpkg.com', 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", 'https://unpkg.com', 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://*.tile.openstreetmap.org', 'https://tile.openstreetmap.org', 'https://unpkg.com'],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
  })
);

app.use(express.urlencoded({ extended: false, limit: '20kb' }));
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(criarSessao());
app.use(flash);
app.use(variaveisGlobais);
app.use(tokenNasViews);
app.use(protecaoCsrf); // a partir daqui, todo POST precisa do token
app.use(rotas);

app.use(paginaNaoEncontrada);
app.use(tratarErros);

const PORTA = Number(process.env.PORT) || 3000;

async function iniciar() {
  await sequelize.sync();
  await store.sync();
  iniciarAlertaDiario();
  app.listen(PORTA, () => console.log(`Janela Certa rodando em http://localhost:${PORTA}`));
}

if (require.main === module) {
  iniciar().catch((erro) => {
    console.error('Não foi possível iniciar o servidor:', erro);
    process.exit(1);
  });
}

module.exports = app;
