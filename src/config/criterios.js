// Critérios usados para classificar cada hora da previsão para pulverização.
// São referências gerais de boas práticas de aplicação, e não regras oficiais
// de cada produto. Sempre confira a bula do produto e a orientação de um agrônomo.
// Para mudar a classificação, basta alterar os valores abaixo.

module.exports = {
  vento: {
    minimoIdeal: 3, // km/h. Abaixo disso há risco de inversão térmica e deriva
    maximoIdeal: 10, // km/h. Acima disso a classificação passa a ATENÇÃO
    maximoAceitavel: 15, // km/h. Acima disso a hora é IMPRÓPRIA
    rajadaMaxima: 20, // km/h. Rajada acima disso torna a hora IMPRÓPRIA
  },
  temperatura: {
    maximaIdeal: 30, // °C. Acima disso a hora é IMPRÓPRIA
  },
  umidade: {
    minimaIdeal: 55, // %. A partir disso é IDEAL
    minimaAceitavel: 50, // %. Entre este valor e o ideal é ATENÇÃO; abaixo é IMPRÓPRIA
  },
  chuva: {
    horasSemChuvaPadrao: 4, // horas sem chuva exigidas depois da aplicação (cada roça pode mudar)
    probabilidadeMaxima: 40, // %. Probabilidade acima disso nas horas checadas é IMPRÓPRIA
  },
  janelas: {
    duracaoMinimaHoras: 2, // janelas de 1 hora só são descartadas
    quantidadeMelhores: 3,
  },
  irrigacao: {
    fatorChuvaEfetiva: 0.8, // parte da chuva que a cultura aproveita de fato
  },
};
