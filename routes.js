// Todas as rotas da aplicação. Cada rota só aponta para um método de controller.

const express = require('express');
const rateLimit = require('express-rate-limit');

const homeController = require('./src/controllers/homeController');
const loginController = require('./src/controllers/loginController');
const cadastroController = require('./src/controllers/cadastroController');
const rocaController = require('./src/controllers/rocaController');
const painelController = require('./src/controllers/painelController');
const perfilController = require('./src/controllers/perfilController');
const { exigirLogin, apenasVisitante } = require('./src/middlewares/autenticacao');

const rotas = express.Router();

// Limita tentativas de login e cadastro para dificultar ataques de força bruta.
const limiteTentativas = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).render('erro', {
      titulo: 'Muitas tentativas',
      mensagem: 'Você fez muitas tentativas seguidas. Espere 15 minutos e tente de novo.',
    });
  },
});

// Páginas públicas
rotas.get('/', homeController.index);
rotas.get('/sobre', homeController.sobre);

// Conta
rotas.get('/login', apenasVisitante, loginController.formulario);
rotas.post('/login', apenasVisitante, limiteTentativas, loginController.entrar);
rotas.post('/logout', exigirLogin, loginController.sair);
rotas.get('/cadastro', apenasVisitante, cadastroController.formulario);
rotas.post('/cadastro', apenasVisitante, limiteTentativas, cadastroController.criar);

// Roças (CRUD) e painel
rotas.get('/rocas/nova', exigirLogin, rocaController.nova);
rotas.post('/rocas', exigirLogin, rocaController.criar);
rotas.get('/rocas/:id', exigirLogin, painelController.painel);
rotas.get('/rocas/:id/editar', exigirLogin, rocaController.editar);
rotas.post('/rocas/:id', exigirLogin, rocaController.atualizar);
rotas.post('/rocas/:id/excluir', exigirLogin, rocaController.excluir);

// API usada pelo gráfico do painel
rotas.get('/api/rocas/:id/previsao', exigirLogin, painelController.previsaoApi);

// Perfil e alertas
rotas.get('/perfil', exigirLogin, perfilController.perfil);
rotas.post('/perfil', exigirLogin, perfilController.atualizar);
rotas.post('/perfil/alerta-teste', exigirLogin, perfilController.alertaTeste);

module.exports = rotas;
