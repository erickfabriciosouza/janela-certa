// Pequenas funções usadas por vários controllers.

// Com a sessão salva no banco, é preciso esperar o salvamento antes de redirecionar;
// senão a mensagem flash pode se perder.
function salvarERedirecionar(req, res, destino) {
  req.session.save(() => res.redirect(destino));
}

// Transforma os erros de validação do Sequelize em mensagens para o usuário.
function mensagensDeValidacao(erro) {
  if (erro.name === 'SequelizeValidationError' || erro.name === 'SequelizeUniqueConstraintError') {
    return [...new Set(erro.errors.map((item) => item.message))]; // sem mensagens repetidas
  }
  return null;
}

module.exports = { salvarERedirecionar, mensagensDeValidacao };
