// Mapa do formulário de roça: o produtor clica no mapa (ou usa a localização do aparelho)
// e as coordenadas vão para os campos de latitude e longitude.

const CENTRO_PADRAO = [-12.67, -39.1]; // Recôncavo Baiano
const elementoMapa = document.getElementById('mapa');

if (elementoMapa && window.L) {
  const campoLatitude = document.getElementById('latitude');
  const campoLongitude = document.getElementById('longitude');
  const status = document.getElementById('status-localizacao');

  const latitudeInicial = parseFloat(campoLatitude.value);
  const longitudeInicial = parseFloat(campoLongitude.value);
  const temPosicao = Number.isFinite(latitudeInicial) && Number.isFinite(longitudeInicial);

  const mapa = L.map(elementoMapa).setView(temPosicao ? [latitudeInicial, longitudeInicial] : CENTRO_PADRAO, temPosicao ? 15 : 10);

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);

  let marcador = null;

  function atualizarCampos(latitude, longitude) {
    campoLatitude.value = latitude.toFixed(4);
    campoLongitude.value = longitude.toFixed(4);
  }

  function posicionarMarcador(latitude, longitude) {
    if (!marcador) {
      marcador = L.marker([latitude, longitude], { draggable: true, title: 'Localização da roça' }).addTo(mapa);
      marcador.on('dragend', () => {
        const { lat, lng } = marcador.getLatLng();
        atualizarCampos(lat, lng);
      });
    } else {
      marcador.setLatLng([latitude, longitude]);
    }
    atualizarCampos(latitude, longitude);
  }

  if (temPosicao) posicionarMarcador(latitudeInicial, longitudeInicial);

  mapa.on('click', (evento) => posicionarMarcador(evento.latlng.lat, evento.latlng.lng));

  // Se o produtor digitar as coordenadas, o marcador acompanha.
  function aoDigitarCoordenadas() {
    const latitude = parseFloat(campoLatitude.value);
    const longitude = parseFloat(campoLongitude.value);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
    posicionarMarcador(latitude, longitude);
    mapa.setView([latitude, longitude]);
  }
  campoLatitude.addEventListener('change', aoDigitarCoordenadas);
  campoLongitude.addEventListener('change', aoDigitarCoordenadas);

  document.getElementById('usar-localizacao')?.addEventListener('click', () => {
    if (!navigator.geolocation) {
      status.textContent = 'Seu navegador não permite obter a localização.';
      return;
    }
    status.textContent = 'Obtendo sua localização...';
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        posicionarMarcador(coords.latitude, coords.longitude);
        mapa.setView([coords.latitude, coords.longitude], 16);
        status.textContent = `Localização marcada (precisão de cerca de ${Math.round(coords.accuracy)} m). Arraste o marcador se precisar ajustar.`;
      },
      () => {
        status.textContent = 'Não foi possível obter a localização. Verifique a permissão do navegador ou clique no mapa.';
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}
