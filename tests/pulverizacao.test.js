const {
  CLASSES,
  montarHoras,
  classificarHora,
  classificarHoras,
  agruparJanelas,
  melhoresJanelas,
  analisarPulverizacao,
} = require('../src/services/pulverizacaoService');
const criterios = require('../src/config/criterios');

// Uma hora com todas as condições dentro do ideal. Cada teste muda só o que interessa.
function horaBoa(extra = {}) {
  return {
    tempo: '2026-01-10T06:00',
    temperatura: 24,
    umidade: 70,
    precipitacao: 0,
    probabilidadeChuva: 5,
    vento: 6,
    rajada: 10,
    ...extra,
  };
}

// Monta uma sequência de horas boas, com horário crescente, para o teste de chuva.
function sequencia(quantidade, alterar = () => ({})) {
  return Array.from({ length: quantidade }, (_, i) =>
    horaBoa({ tempo: `2026-01-10T${String(i).padStart(2, '0')}:00`, ...alterar(i) })
  );
}

function classificarIsolada(extra) {
  const horas = sequencia(6, (i) => (i === 0 ? extra : {}));
  return classificarHora(horas, 0, 4, criterios);
}

describe('vento', () => {
  test.each([
    [2.9, CLASSES.ATENCAO],
    [3, CLASSES.IDEAL],
    [10, CLASSES.IDEAL],
    [10.1, CLASSES.ATENCAO],
    [15, CLASSES.ATENCAO],
    [15.1, CLASSES.IMPROPRIA],
  ])('vento de %p km/h é %p', (vento, esperado) => {
    expect(classificarIsolada({ vento }).classe).toBe(esperado);
  });

  test('rajada exatamente no limite ainda é aceita', () => {
    expect(classificarIsolada({ rajada: 20 }).classe).toBe(CLASSES.IDEAL);
  });

  test('rajada acima do limite torna a hora imprópria', () => {
    const hora = classificarIsolada({ rajada: 20.1 });
    expect(hora.classe).toBe(CLASSES.IMPROPRIA);
    expect(hora.motivos).toContain('rajadas acima de 20 km/h');
  });
});

describe('temperatura', () => {
  test('30 °C ainda é ideal', () => {
    expect(classificarIsolada({ temperatura: 30 }).classe).toBe(CLASSES.IDEAL);
  });

  test('acima de 30 °C é imprópria', () => {
    expect(classificarIsolada({ temperatura: 30.1 }).classe).toBe(CLASSES.IMPROPRIA);
  });
});

describe('umidade', () => {
  test.each([
    [55, CLASSES.IDEAL],
    [54.9, CLASSES.ATENCAO],
    [50, CLASSES.ATENCAO],
    [49.9, CLASSES.IMPROPRIA],
  ])('umidade de %p%% é %p', (umidade, esperado) => {
    expect(classificarIsolada({ umidade }).classe).toBe(esperado);
  });
});

describe('chuva nas próximas N horas', () => {
  test('chuva na própria hora é imprópria', () => {
    const hora = classificarIsolada({ precipitacao: 0.2 });
    expect(hora.classe).toBe(CLASSES.IMPROPRIA);
    expect(hora.motivos).toContain('chuva prevista nesta hora');
  });

  test('chuva dentro das N horas seguintes é imprópria', () => {
    const horas = sequencia(8, (i) => (i === 4 ? { precipitacao: 1 } : {}));
    const hora = classificarHora(horas, 0, 4, criterios);
    expect(hora.classe).toBe(CLASSES.IMPROPRIA);
    expect(hora.motivos).toContain('chuva prevista em 4 h');
  });

  test('chuva logo depois das N horas não afeta a hora', () => {
    const horas = sequencia(8, (i) => (i === 5 ? { precipitacao: 1 } : {}));
    expect(classificarHora(horas, 0, 4, criterios).classe).toBe(CLASSES.IDEAL);
  });

  test('o número de horas sem chuva muda o resultado', () => {
    const horas = sequencia(8, (i) => (i === 5 ? { precipitacao: 1 } : {}));
    expect(classificarHora(horas, 0, 6, criterios).classe).toBe(CLASSES.IMPROPRIA);
  });

  test('probabilidade exatamente no limite é aceita e acima dele é imprópria', () => {
    expect(classificarIsolada({ probabilidadeChuva: 40 }).classe).toBe(CLASSES.IDEAL);
    expect(classificarIsolada({ probabilidadeChuva: 41 }).classe).toBe(CLASSES.IMPROPRIA);
  });

  test('previsão que não cobre as N horas seguintes fica em atenção', () => {
    const horas = sequencia(3);
    expect(classificarHora(horas, 0, 4, criterios).classe).toBe(CLASSES.ATENCAO);
  });
});

describe('valores null vindos da API', () => {
  test('vento, temperatura ou umidade nulos deixam a hora em atenção, sem quebrar', () => {
    expect(classificarIsolada({ vento: null }).classe).toBe(CLASSES.ATENCAO);
    expect(classificarIsolada({ temperatura: null }).classe).toBe(CLASSES.ATENCAO);
    expect(classificarIsolada({ umidade: null }).classe).toBe(CLASSES.ATENCAO);
  });

  test('precipitação nula deixa a hora em atenção', () => {
    expect(classificarIsolada({ precipitacao: null }).classe).toBe(CLASSES.ATENCAO);
  });

  test('probabilidade de chuva nula é ignorada', () => {
    expect(classificarIsolada({ probabilidadeChuva: null }).classe).toBe(CLASSES.IDEAL);
  });

  test('montarHoras aceita variáveis ausentes e arrays com null', () => {
    const horas = montarHoras({
      time: ['2026-01-10T00:00', '2026-01-10T01:00'],
      temperature_2m: [null, 22],
    });
    expect(horas).toHaveLength(2);
    expect(horas[0].temperatura).toBeNull();
    expect(horas[1].vento).toBeNull();
  });

  test('montarHoras com resposta vazia devolve lista vazia', () => {
    expect(montarHoras(null)).toEqual([]);
    expect(montarHoras({})).toEqual([]);
  });
});

describe('agrupamento de janelas', () => {
  const classes = (lista) =>
    lista.map((classe, i) => ({ tempo: `2026-01-10T${String(i).padStart(2, '0')}:00`, classe }));

  test('agrupa horas ideais consecutivas e calcula o fim da janela', () => {
    const horas = classes([
      CLASSES.IMPROPRIA,
      CLASSES.IDEAL,
      CLASSES.IDEAL,
      CLASSES.IDEAL,
      CLASSES.ATENCAO,
    ]);
    expect(agruparJanelas(horas, criterios)).toEqual([
      { inicio: '2026-01-10T01:00', fim: '2026-01-10T04:00', duracaoHoras: 3 },
    ]);
  });

  test('descarta janelas de uma hora só', () => {
    const horas = classes([CLASSES.IDEAL, CLASSES.ATENCAO, CLASSES.IDEAL, CLASSES.IDEAL]);
    const janelas = agruparJanelas(horas, criterios);
    expect(janelas).toHaveLength(1);
    expect(janelas[0].inicio).toBe('2026-01-10T02:00');
  });

  test('janela que termina na virada do dia tem o fim no dia seguinte', () => {
    const horas = [
      { tempo: '2026-01-10T22:00', classe: CLASSES.IDEAL },
      { tempo: '2026-01-10T23:00', classe: CLASSES.IDEAL },
    ];
    expect(agruparJanelas(horas, criterios)[0].fim).toBe('2026-01-11T00:00');
  });

  test('melhores janelas: as mais longas, devolvidas em ordem cronológica', () => {
    const janelas = [
      { inicio: '2026-01-10T06:00', duracaoHoras: 2 },
      { inicio: '2026-01-11T06:00', duracaoHoras: 5 },
      { inicio: '2026-01-12T06:00', duracaoHoras: 3 },
      { inicio: '2026-01-13T06:00', duracaoHoras: 4 },
    ];
    expect(melhoresJanelas(janelas, criterios).map((j) => j.inicio)).toEqual([
      '2026-01-11T06:00',
      '2026-01-12T06:00',
      '2026-01-13T06:00',
    ]);
  });
});

describe('critérios configuráveis', () => {
  test('mudar um limite muda a classificação', () => {
    const maisRigido = { ...criterios, vento: { ...criterios.vento, maximoIdeal: 5 } };
    const horas = sequencia(6);
    expect(classificarHora(horas, 0, 4, criterios).classe).toBe(CLASSES.IDEAL);
    expect(classificarHora(horas, 0, 4, maisRigido).classe).toBe(CLASSES.ATENCAO);
  });
});

describe('análise completa', () => {
  test('ignora horas que já passaram e encontra a próxima janela', () => {
    const hourly = {
      time: Array.from({ length: 12 }, (_, i) => `2026-01-10T${String(i).padStart(2, '0')}:00`),
      temperature_2m: Array(12).fill(24),
      relative_humidity_2m: Array(12).fill(70),
      precipitation: Array(12).fill(0),
      precipitation_probability: Array(12).fill(0),
      wind_speed_10m: Array(12).fill(6),
      wind_gusts_10m: Array(12).fill(10),
    };
    const resultado = analisarPulverizacao(hourly, '2026-01-10T03:00', 4, criterios);

    expect(resultado.horas[0].tempo).toBe('2026-01-10T03:00');
    expect(resultado.proxima.inicio).toBe('2026-01-10T03:00');
    // As últimas 4 horas ficam em atenção porque a previsão acaba antes de cobrir as 4 h seguintes.
    expect(resultado.proxima.fim).toBe('2026-01-10T08:00');
  });

  test('classificarHoras usa o padrão de horas sem chuva quando nada é informado', () => {
    const horas = sequencia(10, (i) => (i === 4 ? { precipitacao: 1 } : {}));
    expect(criterios.chuva.horasSemChuvaPadrao).toBe(4);
    expect(classificarHoras(horas)[0].classe).toBe(CLASSES.IMPROPRIA);
  });
});
