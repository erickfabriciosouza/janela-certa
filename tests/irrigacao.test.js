const {
  obterKc,
  calcularDia,
  calcularIrrigacao,
} = require('../src/services/irrigacaoService');
const criterios = require('../src/config/criterios');

describe('obterKc', () => {
  test('devolve o Kc da FAO-56 para a fase', () => {
    expect(obterKc('mandioca', 'intermediaria')).toBe(0.8);
    expect(obterKc('milho', 'final')).toBe(0.35);
  });

  test('fase de desenvolvimento é a média entre inicial e intermediária', () => {
    expect(obterKc('feijao', 'desenvolvimento')).toBe(0.78); // (0,40 + 1,15) / 2 = 0,775
  });

  test('cultura sem referência na FAO-56 devolve null', () => {
    expect(obterKc('maracuja', 'inicial')).toBeNull();
  });

  test('cultura inexistente gera erro', () => {
    expect(() => obterKc('soja-marciana', 'inicial')).toThrow('Cultura desconhecida');
  });

  test('fase inexistente gera erro', () => {
    expect(() => obterKc('milho', 'colheita')).toThrow('Fase desconhecida');
  });
});

describe('calcularDia', () => {
  test('ETc = ET0 x Kc, descontando a chuva efetiva', () => {
    const dia = calcularDia({ data: '2026-01-10', et0: 5, precipitacao: 1 }, 1.2, criterios);
    expect(dia.etc).toBe(6);
    expect(dia.chuvaEfetiva).toBe(0.8);
    expect(dia.necessidadeMm).toBe(5.2);
    expect(dia.necessidadeLitrosHa).toBe(52000);
  });

  test('chuva efetiva maior que a ETc resulta em necessidade zero', () => {
    const dia = calcularDia({ data: '2026-01-10', et0: 4, precipitacao: 20 }, 0.8, criterios);
    expect(dia.necessidadeMm).toBe(0);
    expect(dia.necessidadeLitrosHa).toBe(0);
  });

  test('ET0 nula não quebra e marca dados incompletos', () => {
    const dia = calcularDia({ data: '2026-01-10', et0: null, precipitacao: 0 }, 0.8, criterios);
    expect(dia.necessidadeMm).toBeNull();
    expect(dia.dadosIncompletos).toBe(true);
  });

  test('precipitação nula é tratada como zero e marcada como incompleta', () => {
    const dia = calcularDia({ data: '2026-01-10', et0: 5, precipitacao: null }, 1, criterios);
    expect(dia.necessidadeMm).toBe(5);
    expect(dia.dadosIncompletos).toBe(true);
  });

  test('fator de chuva efetiva vem dos critérios', () => {
    const semAproveitamento = { ...criterios, irrigacao: { fatorChuvaEfetiva: 0 } };
    const dia = calcularDia({ data: '2026-01-10', et0: 5, precipitacao: 3 }, 1, semAproveitamento);
    expect(dia.necessidadeMm).toBe(5);
  });
});

describe('calcularIrrigacao', () => {
  const daily = {
    time: ['2026-01-10', '2026-01-11', '2026-01-12'],
    et0_fao_evapotranspiration: [5, null, 4],
    precipitation_sum: [0, 2, 10],
  };

  test('soma só os dias com dados e calcula o volume da área', () => {
    const resultado = calcularIrrigacao(daily, 'milho', 'intermediaria', 2, criterios);
    // Dia 1: 5 x 1,2 = 6 mm. Dia 2: sem ET0. Dia 3: 4,8 - 8 = 0.
    expect(resultado.totalMm).toBe(6);
    expect(resultado.totalLitrosHa).toBe(60000);
    expect(resultado.totalLitrosArea).toBe(120000);
    expect(resultado.dias[1].necessidadeMm).toBeNull();
  });

  test('maracujá fica sem referência, sem quebrar', () => {
    const resultado = calcularIrrigacao(daily, 'maracuja', 'inicial', 1, criterios);
    expect(resultado.semReferencia).toBe(true);
    expect(resultado.totalMm).toBe(0);
  });

  test('resposta vazia da API devolve lista vazia', () => {
    const resultado = calcularIrrigacao(null, 'milho', 'inicial', 1, criterios);
    expect(resultado.dias).toEqual([]);
  });
});
