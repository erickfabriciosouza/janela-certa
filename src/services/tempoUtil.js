// Funções de data e hora. A Open-Meteo, com timezone=auto, devolve os horários
// no fuso local da roça ("2026-01-10T06:00"), junto com o deslocamento em segundos.
// Trabalhamos com esses textos para não misturar o fuso do servidor com o da roça.

// Horário local atual da roça, arredondado para a hora cheia: "AAAA-MM-DDTHH:00".
function agoraLocal(utcOffsetSeconds = 0, agora = new Date()) {
  const local = new Date(agora.getTime() + utcOffsetSeconds * 1000);
  return `${local.toISOString().slice(0, 13)}:00`;
}

function hojeLocal(utcOffsetSeconds = 0, agora = new Date()) {
  return agoraLocal(utcOffsetSeconds, agora).slice(0, 10);
}

function somarDias(dataTexto, dias) {
  const data = new Date(`${dataTexto}T00:00:00Z`);
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

// Data de hoje num fuso IANA (ex.: "America/Bahia"), usada pelo job de alertas.
function dataNoFuso(fuso, agora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(agora); // AAAA-MM-DD
}

function horaNoFuso(fuso, agora = new Date()) {
  const hora = new Intl.DateTimeFormat('en-GB', { timeZone: fuso, hour: '2-digit', hourCycle: 'h23' }).format(agora);
  return Number(hora);
}

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

// "2026-01-10T06:00" -> "sáb, 10/01"
function formatarDia(tempo) {
  const [ano, mes, dia] = tempo.slice(0, 10).split('-').map(Number);
  const semana = DIAS_SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
  return `${semana}, ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;
}

function formatarHora(tempo) {
  return `${tempo.slice(11, 13)}h`;
}

// Descreve a janela em linguagem natural: "Amanhã, 06h às 09h".
function descreverJanela(janela, hoje) {
  const diaInicio = janela.inicio.slice(0, 10);
  let rotulo = formatarDia(janela.inicio);
  if (diaInicio === hoje) rotulo = 'Hoje';
  else if (diaInicio === somarDias(hoje, 1)) rotulo = 'Amanhã';

  // Uma janela que termina à meia-noite aparece como "às 00h"; se passar disso, avisamos.
  const terminaNoMesmoDia = janela.fim.slice(0, 10) === diaInicio || janela.fim.endsWith('T00:00');
  const fim = terminaNoMesmoDia ? formatarHora(janela.fim) : `${formatarHora(janela.fim)} do dia seguinte`;
  return `${rotulo}, ${formatarHora(janela.inicio)} às ${fim}`;
}

module.exports = { agoraLocal, hojeLocal, somarDias, dataNoFuso, horaNoFuso, formatarDia, formatarHora, descreverJanela };
