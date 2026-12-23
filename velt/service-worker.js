// Subí este número cada vez que cambies la web, así los celulares toman lo nuevo.
const VERSION = 'veltic-v12';

const BASE = [
  '/', '/index.html', '/webs.html', '/css/veltic.css', '/fonts/archivo.woff2',
  '/js/sitio.js', '/js/medida.js', '/js/catalogo.js', '/js/quien.js', '/js/firebase.js', '/js/utils/formato.js',
  '/img/portada-cel.webp', '/manifest.json',
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(BASE.map((u) => c.add(u)))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Páginas, estilos y código: primero la red, y el guardado solo si no hay conexión.
// Imágenes y tipografía: primero lo guardado.
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;

  const guardar = (r) => {
    if (r.ok) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(request, copia)); }
    return r;
  };

  if (/\.(webp|png|jpg|svg|woff2)$/.test(url.pathname)) {
    e.respondWith(caches.match(request).then((g) => g || fetch(request).then(guardar)));
  } else {
    e.respondWith(fetch(request).then(guardar).catch(() => caches.match(request).then((g) => g || caches.match('/index.html'))));
  }
});
