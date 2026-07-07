import { $id, $qsa } from './utils/dom.js';

function corriendoInstalada() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function esIOS() {
  return /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
}

export function iniciarInstalacionPWA() {
  const btnInstalar = $id('btnInstalarApp');
  const btnInstalarIOS = $id('btnInstalarIOS');
  const modalIOS = $id('modalInstalarIOS');

  if (corriendoInstalada()) return; // ya está instalada, no mostramos nada

  let promptDiferido = null;

  if (esIOS()) {
    // Safari iOS nunca dispara beforeinstallprompt — mostramos instrucciones manuales
    if (btnInstalarIOS) btnInstalarIOS.style.display = 'inline-flex';
    btnInstalarIOS?.addEventListener('click', () => {
      modalIOS?.classList.add('visible');
    });
    $qsa('[data-cerrar-modal-ios]').forEach((el) => el.addEventListener('click', () => {
      modalIOS?.classList.remove('visible');
    }));
    return;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptDiferido = e;
    if (btnInstalar) btnInstalar.style.display = 'inline-flex';
  });

  btnInstalar?.addEventListener('click', async () => {
    if (!promptDiferido) return;
    promptDiferido.prompt();
    await promptDiferido.userChoice;
    promptDiferido = null;
    btnInstalar.style.display = 'none';
  });

  window.addEventListener('appinstalled', () => {
    if (btnInstalar) btnInstalar.style.display = 'none';
  });
}
