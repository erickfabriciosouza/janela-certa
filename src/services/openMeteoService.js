// Integração com a API de previsão da Open-Meteo (https://open-meteo.com).
// Toda chamada sai do servidor. O navegador nunca fala direto com a API.

const fs = require('fs');
const path = require('path');
const { hojeLocal, somarDias } = require('./tempoUtil');

const URL_BASE = 'https://api.open-meteo.com/v1/forecast';
const TEMPO_LIMITE_MS = 8000;
const VALIDADE_CACHE_MS = 60 * 60 * 1000; // 1 hora

const VARIAVEIS_HORARIAS = [
  'temperature_2m',
  'relative_humidity_2m',
  'precipitation',
  'precipitation_probability',
  'wind_speed_10m',
  'wind_gusts_10m',
  'et0_fao_evapotranspiration',
];
const VARIAVEIS_DIARIAS = ['et0_fao_evapotranspiration', 'precipitation_sum'];

const cache = new Map();

class ErroPrevisao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroPrevisao';
  }
}

function usarDadosSimulados() {
  return process.env.USAR_DADOS_SIMULADOS === 'true';
}

// Coordenadas arredondadas em 2 casas (cerca de 1 km): roças vizinhas dividem o cache.
function chaveCache(latitude, longitude) {
  return `${Number(latitude).toFixed(2)},${Number(longitude).toFixed(2)}`;
}

function montarUrl(latitude, longitude) {
  const parametros = new URLSearchParams({
    latitude: Number(latitude).toFixed(4),
    longitude: Number(longitude).toFixed(4),
    hourly: VARIAVEIS_HORARIAS.join(','),
    daily: VARIAVEIS_DIARIAS.join(','),
    timezone: 'auto',
    wind_speed_unit: 'kmh',
    forecast_days: '7',
  });
  return `${URL_BASE}?${parametros}`;
}

async function buscarNaApi(latitude, longitude) {
  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);

  try {
    const resposta = await fetch(montarUrl(latitude, longitude), { signal: controle.signal });
    if (!resposta.ok) {
      throw new ErroPrevisao(`A Open-Meteo respondeu com erro (${resposta.status}). Tente de novo em alguns minutos.`);
    }
    const dados = await resposta.json();
    if (!dados.hourly || !dados.daily) throw new ErroPrevisao('A previsão veio incompleta. Tente de novo mais tarde.');
    return dados;
  } catch (erro) {
    if (erro instanceof ErroPrevisao) throw erro;
    if (erro.name === 'AbortError') {
      throw new ErroPrevisao('A Open-Meteo demorou demais para responder. Tente de novo em alguns minutos.');
    }
    throw new ErroPrevisao('Não foi possível conectar à Open-Meteo. Verifique a conexão com a internet.');
  } finally {
    clearTimeout(temporizador);
  }
}

// O arquivo de exemplo tem datas fixas. Aqui elas são trocadas para começar hoje,
// assim o modo simulado sempre mostra "hoje", "amanhã" e os próximos dias.
function carregarDadosSimulados(latitude, longitude) {
  const arquivo = path.join(__dirname, '..', 'fixtures', 'previsao-exemplo.json');
  const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));
  const hoje = hojeLocal(dados.utc_offset_seconds);

  dados.daily.time = dados.daily.time.map((_, i) => somarDias(hoje, i));
  dados.hourly.time = dados.hourly.time.map((tempo, i) => `${somarDias(hoje, Math.floor(i / 24))}T${tempo.slice(11)}`);
  dados.latitude = Number(latitude);
  dados.longitude = Number(longitude);
  return dados;
}

// Devolve { dados, atualizadoEm, simulado }. Lança ErroPrevisao com mensagem amigável.
async function obterPrevisao(latitude, longitude) {
  if (usarDadosSimulados()) {
    return { dados: carregarDadosSimulados(latitude, longitude), atualizadoEm: new Date(), simulado: true };
  }

  const chave = chaveCache(latitude, longitude);
  const emCache = cache.get(chave);
  if (emCache && Date.now() - emCache.atualizadoEm.getTime() < VALIDADE_CACHE_MS) return emCache;

  const resultado = { dados: await buscarNaApi(latitude, longitude), atualizadoEm: new Date(), simulado: false };
  cache.set(chave, resultado);
  return resultado;
}

function limparCache() {
  cache.clear();
}

module.exports = { obterPrevisao, ErroPrevisao, montarUrl, chaveCache, limparCache };
