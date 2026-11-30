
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
let facingMode = 'environment';
let pendingInstallPrompt = null;
let busy = false;
let requestId = 0;

function setStatus(message) {
  statusText.textContent = message;
}

function refreshControls() {
  btnAbrir.disabled = busy || Boolean(stream);
  btnCambiar.disabled = busy || !stream;
  btnCerrar.disabled = !stream && !busy;
}

function stopCamera() {
  requestId += 1;

  if (stream) {
    stream.getTracks().forEach(function(track) {
      track.stop();
    });

    stream = null;
  }

  video.pause();
  video.srcObject = null;
  video.hidden = true;
  placeholder.hidden = false;

  refreshControls();
}

function startCamera(mode) {
  if (!navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia) {
    setStatus(
      'Cámara no disponible. Abre esta página mediante HTTPS o localhost en un navegador compatible.'
    );

    return Promise.resolve(false);
  }

  if (busy) {
    return Promise.resolve(false);
  }

  stopCamera();

  const currentRequest = requestId;

  busy = true;
  refreshControls();

  setStatus('Solicitando acceso a la cámara…');

  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: {
        ideal: mode
      }
    }
  })
  .then(function(newStream) {
    if (document.hidden || currentRequest !== requestId) {
      newStream.getTracks().forEach(function(track) {
        track.stop();
      });

      if (currentRequest === requestId) {
        setStatus(
          'Cámara detenida porque la página no está visible.'
        );
      }

      return false;
    }

    stream = newStream;
    facingMode = mode;

    video.srcObject = stream;
    video.hidden = false;
    placeholder.hidden = true;

    return video.play().then(function() {
      if (document.hidden || currentRequest !== requestId) {
        if (currentRequest === requestId) {
          stopCamera();
        }

        return false;
      }

      setStatus(
        'Cámara encendida. Lente solicitado: ' +
        (mode === 'environment' ? 'trasero' : 'frontal') +
        '.'
      );

      return true;
    });
  })
  .catch(function(err) {
    if (currentRequest !== requestId) {
      return false;
    }

    stopCamera();

    if (err.name === 'NotAllowedError' ||
        err.name === 'PermissionDeniedError') {
      setStatus(
        'Permiso denegado. Habilita la cámara en la configuración del navegador y vuelve a intentar.'
      );
    } else if (err.name === 'NotFoundError' ||
               err.name === 'OverconstrainedError') {
      setStatus(
        'No se encontró una cámara compatible en este dispositivo.'
      );
    } else {
      setStatus(
        'No se pudo abrir la cámara (' +
        (err.name || 'error desconocido') +
        ').'
      );
    }

    return false;
  })
  .finally(function() {
    if (currentRequest === requestId) {
      busy = false;
      refreshControls();
    }
  });
}

btnAbrir.addEventListener('click', function() {
  modal.hidden = false;
  btnAceptar.focus();
});

btnCancelar.addEventListener('click', function() {
  modal.hidden = true;
  btnAbrir.focus();

  setStatus('No se solicitó permiso para utilizar la cámara.');
});

btnAceptar.addEventListener('click', function() {
  modal.hidden = true;
  startCamera(facingMode);
});

btnCambiar.addEventListener('click', function() {
  const nextMode =
    facingMode === 'environment' ? 'user' : 'environment';

  startCamera(nextMode);
});

btnCerrar.addEventListener('click', function() {
  stopCamera();
  busy = false;
  refreshControls();

  setStatus('Cámara apagada. Sensor liberado.');
});

document.addEventListener('visibilitychange', function() {
  if (document.hidden && (stream || busy)) {
    stopCamera();
    busy = false;
    refreshControls();

    setStatus('Cámara detenida al salir de la aplicación.');
  }
});

window.addEventListener('pagehide', function() {
  stopCamera();
  busy = false;
  refreshControls();
});

const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' &&
   navigator.maxTouchPoints > 1);

const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

if (isStandalone) {
  installMessage.textContent =
    'Ya estás usando la versión instalada.';
} else if (isIOS) {
  installMessage.textContent =
    'En iPhone: abre esta página en Safari, toca Compartir y selecciona "Agregar a inicio".';
} else {
  installMessage.textContent =
    'En Android/Chrome puedes instalarla desde el navegador cuando esté disponible.';
}

window.addEventListener('beforeinstallprompt', function(event) {
  event.preventDefault();

  pendingInstallPrompt = event;

  if (!isStandalone) {
    btnInstalar.hidden = false;
  }
});

btnInstalar.addEventListener('click', function() {
  if (!pendingInstallPrompt) {
    return;
  }

  const promptEvent = pendingInstallPrompt;
  pendingInstallPrompt = null;

  btnInstalar.hidden = true;

  promptEvent.prompt();

  promptEvent.userChoice
    .then(function(choice) {
      installMessage.textContent =
        choice.outcome === 'accepted'
          ? 'Solicitud de instalación aceptada.'
          : 'Puedes instalarla más adelante desde el menú del navegador.';
    })
    .catch(function(error) {
      console.error('Error de instalación:', error);

      installMessage.textContent =
        'No se pudo completar la solicitud de instalación.';
    });
});

window.addEventListener('appinstalled', function() {
  btnInstalar.hidden = true;

  installMessage.textContent = 'Aplicación instalada.';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('./sw.js')
      .then(function(registration) {
        console.log(
          'Service Worker registrado correctamente:',
          registration.scope
        );
      })
      .catch(function(error) {
        console.warn(
          'No se pudo registrar el Service Worker:',
          error
        );
      });
  });
}

refreshControls();
