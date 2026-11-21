// Gráfico do painel: vento e umidade por hora, com o fundo de cada hora
// colorido conforme a classificação para pulverização.

const canvas = document.getElementById('grafico-horas');
const estado = document.getElementById('estado-grafico');

const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

function rotuloHora(tempo) {
  const [ano, mes, dia] = tempo.slice(0, 10).split('-').map(Number);
  const semana = DIAS_SEMANA[new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()];
  const hora = tempo.slice(11, 13);
  return hora === '00' ? `${semana} ${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}` : `${hora}h`;
}

function corDaVariavel(nome) {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
}

// Plugin do Chart.js que pinta uma faixa atrás de cada hora, antes de desenhar as linhas.
function pluginFaixasDeClassificacao(horas) {
  const cores = {
    IDEAL: corDaVariavel('--faixa-ideal'),
    'ATENÇÃO': corDaVariavel('--faixa-atencao'),
    'IMPRÓPRIA': corDaVariavel('--faixa-impropria'),
  };

  return {
    id: 'faixasDeClassificacao',
    beforeDatasetsDraw(grafico) {
      const { ctx, chartArea, scales } = grafico;
      const larguraHora = (chartArea.right - chartArea.left) / horas.length;

      ctx.save();
      horas.forEach((hora, i) => {
        const centro = scales.x.getPixelForValue(i);
        ctx.fillStyle = cores[hora.classe];
        ctx.fillRect(centro - larguraHora / 2, chartArea.top, larguraHora, chartArea.bottom - chartArea.top);
      });
      ctx.restore();
    },
  };
}

function desenharGrafico(horas) {
  const corVento = corDaVariavel('--cor-primaria-escura');
  const corUmidade = corDaVariavel('--cor-agua');
  const corTexto = corDaVariavel('--cor-texto-suave');

  return new Chart(canvas, {
    type: 'line',
    data: {
      labels: horas.map((hora) => rotuloHora(hora.tempo)),
      datasets: [
        {
          label: 'Vento (km/h)',
          data: horas.map((hora) => hora.vento),
          borderColor: corVento,
          backgroundColor: corVento,
          yAxisID: 'vento',
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.3,
        },
        {
          label: 'Rajada (km/h)',
          data: horas.map((hora) => hora.rajada),
          borderColor: corVento,
          backgroundColor: corVento,
          borderDash: [5, 4],
          yAxisID: 'vento',
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.3,
        },
        {
          label: 'Umidade (%)',
          data: horas.map((hora) => hora.umidade),
          borderColor: corUmidade,
          backgroundColor: corUmidade,
          yAxisID: 'umidade',
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      spanGaps: false, // hora sem dado aparece como falha na linha, nunca como zero
      plugins: {
        legend: { position: 'bottom', labels: { color: corTexto, usePointStyle: true, pointStyle: 'line' } },
        tooltip: {
          callbacks: {
            title: (itens) => {
              const hora = horas[itens[0].dataIndex];
              return `${hora.tempo.slice(8, 10)}/${hora.tempo.slice(5, 7)} às ${hora.tempo.slice(11, 13)}h · ${hora.classe}`;
            },
            label: (item) => {
              const valor = item.parsed.y;
              return `${item.dataset.label}: ${valor === null ? 'sem dado' : valor.toLocaleString('pt-BR')}`;
            },
            footer: (itens) => {
              const { motivos, temperatura, precipitacao } = horas[itens[0].dataIndex];
              const linhas = [
                `Temperatura: ${temperatura ?? 'sem dado'} °C · Chuva: ${precipitacao ?? 'sem dado'} mm`,
              ];
              if (motivos.length) linhas.push(...motivos.map((motivo) => `• ${motivo}`));
              else linhas.push('• dentro de todos os critérios');
              return linhas;
            },
          },
        },
      },
      scales: {
        x: {
          // Mostra só a virada do dia e o meio-dia, para o eixo não ficar poluído.
          ticks: {
            color: corTexto,
            autoSkip: false,
            maxRotation: 0,
            callback: (_, indice) => {
              const hora = horas[indice].tempo.slice(11, 13);
              return hora === '00' || hora === '12' ? rotuloHora(horas[indice].tempo) : '';
            },
          },
          grid: { display: false },
        },
        vento: {
          type: 'linear',
          position: 'left',
          beginAtZero: true,
          title: { display: true, text: 'Vento (km/h)', color: corTexto },
          ticks: { color: corTexto },
        },
        umidade: {
          type: 'linear',
          position: 'right',
          min: 0,
          max: 100,
          title: { display: true, text: 'Umidade (%)', color: corTexto },
          ticks: { color: corTexto },
          grid: { drawOnChartArea: false },
        },
      },
    },
    plugins: [pluginFaixasDeClassificacao(horas)],
  });
}

async function carregarGrafico() {
  if (!canvas || !window.Chart) return;

  try {
    const resposta = await fetch(canvas.dataset.url, { headers: { Accept: 'application/json' } });
    const corpo = await resposta.json();
    if (!resposta.ok) throw new Error(corpo.erro || 'Não foi possível carregar o gráfico.');
    if (!corpo.horas.length) throw new Error('Não há horas futuras na previsão.');

    desenharGrafico(corpo.horas);
    estado.textContent = '';
    estado.hidden = true;
  } catch (erro) {
    estado.textContent = erro.message;
    estado.classList.add('estado-grafico--erro');
  }
}

carregarGrafico();
