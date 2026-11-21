// Comportamentos usados em todas as páginas.

// Menu hambúrguer no celular.
const botaoMenu = document.querySelector('.botao-menu');
const menu = document.getElementById('menu-principal');

if (botaoMenu && menu) {
  botaoMenu.addEventListener('click', () => {
    const aberto = botaoMenu.getAttribute('aria-expanded') === 'true';
    botaoMenu.setAttribute('aria-expanded', String(!aberto));
    menu.classList.toggle('menu--aberto', !aberto);
  });
}

// Pede confirmação antes de ações destrutivas (botões com data-confirmar).
document.querySelectorAll('[data-confirmar]').forEach((botao) => {
  botao.addEventListener('click', (evento) => {
    if (!window.confirm(botao.dataset.confirmar)) evento.preventDefault();
  });
});
