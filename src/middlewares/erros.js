function paginaNaoEncontrada(req, res) {
  res.status(404).render('404', { titulo: 'Página não encontrada' });
}

// O Express reconhece um middleware de erro pelos quatro parâmetros.
// eslint-disable-next-line no-unused-vars
function tratarErros(erro, req, res, next) {
  if (erro.code === 'EBADCSRFTOKEN') {
    res.status(403);
    if (req.path.startsWith('/api/')) return res.json({ erro: 'Token de segurança inválido. Recarregue a página.' });
    return res.render('erro', {
      titulo: 'Formulário expirado',
      mensagem: 'O formulário expirou ou não veio do Janela Certa. Volte, recarregue a página e tente de novo.',
    });
  }

  console.error(erro);
  res.status(500);
  if (req.path.startsWith('/api/')) return res.json({ erro: 'Erro interno. Tente de novo em instantes.' });
  return res.render('erro', {
    titulo: 'Algo deu errado',
    mensagem: 'Tivemos um problema ao processar seu pedido. Tente de novo em instantes.',
  });
}

module.exports = { paginaNaoEncontrada, tratarErros };
