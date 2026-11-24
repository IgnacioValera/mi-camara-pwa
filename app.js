const video = document.querySelector('#video');
const placeholder = document.querySelector('#placeholder');
const statusText = document.querySelector('#status');
const btnAbrir = document.querySelector('#btn-abrir');
const btnCambiar = document.querySelector('#btn-cambiar');
const btnCerrar = document.querySelector('#btn-cerrar');
const modal = document.querySelector('#permission-modal');
const btnAceptar = document.querySelector('#btn-aceptar');
const btnCancelar = document.querySelector('#btn-cancelar');
const btnInstalar = document.querySelector('#btn-instalar');
const installMessage = document.querySelector('#install-message');

let stream = null;
let facingMode = 'environment'; // trasera por defecto; 'user' es frontal
let pendingInstallPrompt = null;
let busy = false;

function setStatus(message) { statusText.textContent = message; }
function refreshControls() {
  btnAbrir.disabled = busy || Boolean(stream);
  btnCambiar.disabled = busy || !stream;
  btnCerrar.disabled = busy || !stream;
}
function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop()); // libera hardware
    stream = null;
  }
  video.pause();
  video.srcObject = null;
  video.hidden = true;
  placeholder.hidden = false;
  refreshControls();
}
async function startCamera(mode) {
  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus('Cámara no disponible. Abre esta página mediante HTTPS o localhost en un navegador compatible.');
    return false;
  }
  busy = true;
  refreshControls();
  stopCamera(); // crucial antes de alternar lentes
  setStatus('Solicitando acceso a la cámara…');
  try {
    const newStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: mode } }
    });
    // Si el usuario cambió de página mientras se esperaba el permiso, liberar recursos.
    if (document.hidden) {
      newStream.getTracks().forEach(track => track.stop());
      setStatus('Cámara detenida porque la página no está visible.');
      return false;
    }
    stream = newStream;
    facingMode = mode;
    video.srcObject = stream;
    video.hidden = false;
    placeholder.hidden = true;
    await video.play();
    setStatus(`Cámara encendida. Lente solicitado: ${mode === 'environment' ? 'trasero' : 'frontal'}.`);
    return true;
  } catch (err) {
    stopCamera();
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      setStatus('Permiso denegado. Habilita la cámara en la configuración del navegador y vuelve a intentar.');
    } else if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') {
      setStatus('No se encontró una cámara compatible en este dispositivo.');
    } else {
      setStatus(`No se pudo abrir la cámara (${err.name || 'error desconocido'}).`);
    }
    return false;
  } finally {
    busy = false;
    refreshControls();
  }
}

// Pre-permiso: primero explicamos, solo Continuar solicita el permiso nativo.
btnAbrir.addEventListener('click', () => {
  modal.hidden = false;
  btnAceptar.focus();
});
btnCancelar.addEventListener('click', () => {
  modal.hidden = true;
  btnAbrir.focus();
  setStatus('No se solicitó permiso para utilizar la cámara.');
});
btnAceptar.addEventListener('click', async () => {
  modal.hidden = true;
  await startCamera(facingMode);
});
btnCambiar.addEventListener('click', async () => {
  const nextMode = facingMode === 'environment' ? 'user' : 'environment';
  await startCamera(nextMode);
});
btnCerrar.addEventListener('click', () => {
  stopCamera();
  setStatus('Cámara apagada. Sensor liberado.');
});
// No mantener la cámara activa en segundo plano.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && stream) {
    stopCamera();
    setStatus('Cámara detenida al salir de la aplicación.');
  }
});
window.addEventListener('pagehide', stopCamera);

// iPhone/iPad Safari: no existe beforeinstallprompt.
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;
if (isStandalone) {
  installMessage.textContent = 'Ya estás usando la versión instalada.';
} else if (isIOS) {
  installMessage.textContent = 'En iPhone: abre esta página en Safari, toca Compartir y selecciona “Agregar a inicio”.';
} else {
  installMessage.textContent = 'En Android/Chrome puedes instalarla desde el navegador cuando esté disponible.';
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pendingInstallPrompt = event;
  if (!isStandalone) btnInstalar.hidden = false;
});
btnInstalar.addEventListener('click', async () => {
  if (!pendingInstallPrompt) return;
  const promptEvent = pendingInstallPrompt;
  pendingInstallPrompt = null;
  btnInstalar.hidden = true;
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  installMessage.textContent = choice.outcome === 'accepted'
    ? 'Solicitud de instalación aceptada.'
    : 'Puedes instalarla más adelante desde el menú del navegador.';
});
window.addEventListener('appinstalled', () => {
  btnInstalar.hidden = true;
  installMessage.textContent = 'Aplicación instalada.';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js')
      .catch(error => console.warn('No se pudo registrar el service worker:', error));
  });
}
