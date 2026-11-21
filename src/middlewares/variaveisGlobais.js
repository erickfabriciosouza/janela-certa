// Variáveis disponíveis em todas as views.
const { culturas, fases } = require('../config/culturas');
const criterios = require('../config/criterios');
const { formatarDia, formatarHora } = require('../services/tempoUtil');

// Funções de formatação usadas nas views. Valor ausente aparece como "n/d" (não disponível).
const formatar = {
  numero(valor, casas = 1) {
    if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return 'n/d';
    return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  },
  inteiro(valor) {
    if (valor === null || valor === undefined) return 'n/d';
    return Math.round(valor).toLocaleString('pt-BR');
  },
  dia: (tempo) => formatarDia(tempo),
  hora: (tempo) => formatarHora(tempo),
  dataHora(data) {
    return new Date(data).toLocaleString('pt-BR', {
      timeZone: process.env.FUSO_HORARIO || 'America/Bahia',
      dateStyle: 'short',
      timeStyle: 'short',
    });
  },
  // IDEAL -> "ideal", ATENÇÃO -> "atencao", IMPRÓPRIA -> "impropria" (para classes CSS)
  classeCss(classe) {
    return String(classe).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  },
};

function variaveisGlobais(req, res, next) {
  res.locals.formatar = formatar;
  res.locals.produtor = req.session.produtor || null;
  res.locals.mensagens = {
    sucesso: req.flash('sucesso'),
    erro: req.flash('erro'),
  };
  res.locals.caminhoAtual = req.path;
  res.locals.culturas = culturas;
  res.locals.fases = fases;
  res.locals.criterios = criterios;
  res.locals.modoSimulado = process.env.USAR_DADOS_SIMULADOS === 'true';
  next();
}

module.exports = variaveisGlobais;
