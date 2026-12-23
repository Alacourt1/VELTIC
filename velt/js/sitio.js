// Arranque de todas las páginas públicas.
import { linkWhatsapp, SALUDO } from './utils/formato.js';
import { iniciarMedida } from './medida.js';

document.querySelectorAll('[data-wa]').forEach((a) => {
  a.href = linkWhatsapp(a.dataset.wa || SALUDO);
  a.target = '_blank';
  a.rel = 'noopener';
});

document.querySelectorAll('form[data-medida]').forEach(iniciarMedida);

const anio = document.querySelector('[data-anio]');
if (anio) anio.textContent = new Date().getFullYear();

// El botón fijo aparece cuando la portada y el cierre no están a la vista,
// así nunca tapa otro botón de WhatsApp.
const fijo = document.querySelector('.wa-fijo');
const tapas = document.querySelectorAll('.portada, .tapa, .cierre, .pie');
if (fijo && 'IntersectionObserver' in window) {
  const visibles = new Set();
  const ojo = new IntersectionObserver((marcas) => {
    marcas.forEach((m) => (m.isIntersecting ? visibles.add(m.target) : visibles.delete(m.target)));
    fijo.classList.toggle('visible', visibles.size === 0);
  }, { rootMargin: '-12% 0px -12% 0px' });
  tapas.forEach((t) => ojo.observe(t));
}

// La hoja del acuerdo se firma cuando aparece en pantalla.
const hoja = document.querySelector('[data-firma]');
if (hoja && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  hoja.classList.add('por-firmar');
  const mira = new IntersectionObserver(([m]) => {
    if (!m.isIntersecting) return;
    mira.disconnect();
    hoja.classList.add('firmada');
    requestAnimationFrame(() => hoja.classList.remove('por-firmar'));
  }, { threshold: 0.35 });
  mira.observe(hoja);
}

// Los datos del panel se piden después de mostrar la página.
const pedir = async () => {
  const { pintarPlanes } = await import('./catalogo.js');
  pintarPlanes();
  const quien = document.querySelector('.quien');
  if (quien) {
    const { pintarQuien } = await import('./quien.js');
    pintarQuien(quien);
  }
};
if (document.readyState === 'complete') pedir(); else addEventListener('load', pedir, { once: true });

if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('service-worker.js').catch(() => {}));
}

// Si el rubro que escriben ya tiene demo, se la ofrece ahí mismo
const pista = document.querySelector('[data-pista]');
const rubro = document.querySelector('form[data-ejemplos] [name=rubro]');
if (pista && rubro) {
  const demos = [[/past|tort|reposter|cupcake|panader|dulce/i, 'pasteleria', 'pastelerías'], [/caba[ñn]|hosped|aloj|hotel|hostel|posada|turis|temporad/i, 'cabanas', 'cabañas'], [/kiosc|kiosk|almac|despens|drugst|polirr|autoserv/i, 'kiosco', 'kioscos']];
  rubro.addEventListener('input', () => {
    const d = demos.find(([r]) => r.test(rubro.value));
    pista.hidden = !d;
    if (d) { const a = pista.querySelector('a'); a.href = `/demos/${d[1]}/`; a.textContent = `Hay una demo para ${d[2]}. Probala.`; }
  });
}
