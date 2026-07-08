// Subí este número cada vez que hagas cambios importantes de CSS/JS
// para forzar que los navegadores descarten el cache viejo.
const CACHE_VERSION = 'velt-v5';

const ASSETS_ESTATICOS = [
  '/index.html',
  '/landing-page.html',
  '/webs.html',
  '/marketing.html',
  '/crm.html',
  '/apps.html',
  '/sistemas.html',
  '/css/styles.css',
  '/js/firebase.js',
  '/js/catalogo.js',
  '/js/carrito.js',
  '/js/asesor.js',
  '/js/pwa-install.js',
  '/js/nav.js',
  '/js/terminal.js',
  '/js/utils/dom.js',
  '/js/utils/format.js',
  '/js/utils/toast.js',
  '/js/utils/storage.js',
  '/manifest.json',
  '/img/icon-192.png',
  '/img/icon-512.png',
  '/img/icon-192-maskable.png',
  '/img/icon-512-maskable.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(ASSETS_ESTATICOS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Estrategia: network-first para HTML (siempre la versión más nueva si hay conexión),
// cache-first para el resto de los assets estáticos.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  // No cachear llamadas a Firebase/Firestore ni a Google Fonts — deben ir siempre a red.
  if (request.url.includes('firestore.googleapis.com') ||
      request.url.includes('googleapis.com/identitytoolkit') ||
      request.url.includes('fonts.googleapis.com') ||
      request.url.includes('fonts.gstatic.com') ||
      request.url.includes('gstatic.com/firebasejs')) {
    return;
  }

  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone));
          return res;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});
