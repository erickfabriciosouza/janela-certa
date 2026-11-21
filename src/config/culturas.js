// Coeficientes de cultura (Kc) por fase.
//
// Fonte: FAO Irrigation and Drainage Paper 56 (Allen et al., 1998), Tabela 12,
// "Single (time-averaged) crop coefficients". https://www.fao.org/4/x0490e/x0490e0b.htm
//
// A FAO-56 traz três valores por cultura: Kc inicial, Kc intermediário (mid) e Kc final (end).
// A fase de desenvolvimento não tem valor próprio na tabela; seguindo a orientação do projeto,
// usamos a média entre o Kc inicial e o intermediário.
//
// Escolhas feitas quando a tabela traz mais de uma linha para a mesma cultura:
// - Mandioca: linha "Cassava, year 1" (ciclo de um ano).
// - Milho: linha "Maize, field (grain)". A tabela deixa o Kc inicial em branco e usa o valor
//   do grupo de cereais (0,30). Kc final de 0,35 (grão seco no campo).
// - Feijão: linha "Beans, dry".
// - Laranja: linha "Citrus, no ground cover, 70% canopy".
// - Banana: linha "Banana, 1st year".
// - Maracujá: NÃO consta na Tabela 12 da FAO-56. Por isso ele fica sem Kc, e o sistema
//   informa que não há coeficiente de referência em vez de inventar um valor.

function media(a, b) {
  // O 1e-9 compensa o erro de ponto flutuante (0,40 + 1,15 vira 1,5499999...)
  return Math.round(((a + b) / 2) * 100 + 1e-9) / 100;
}

function criarCultura(nome, inicial, intermediaria, final) {
  return {
    nome,
    kc: {
      inicial,
      desenvolvimento: media(inicial, intermediaria),
      intermediaria,
      final,
    },
  };
}

const culturas = {
  mandioca: criarCultura('Mandioca', 0.3, 0.8, 0.3),
  milho: criarCultura('Milho', 0.3, 1.2, 0.35),
  feijao: criarCultura('Feijão', 0.4, 1.15, 0.35),
  laranja: criarCultura('Laranja', 0.7, 0.65, 0.7),
  banana: criarCultura('Banana', 0.5, 1.1, 1.0),
  maracuja: { nome: 'Maracujá', kc: null }, // fora da FAO-56, ver comentário acima
};

const fases = {
  inicial: 'Inicial',
  desenvolvimento: 'Desenvolvimento',
  intermediaria: 'Intermediária',
  final: 'Final',
};

module.exports = { culturas, fases };
