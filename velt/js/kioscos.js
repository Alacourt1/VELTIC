// Página de kioscos: cada cartelito es una pregunta y la respuesta la da el sistema.
import { linkWhatsapp } from './utils/formato.js';

const carteles = [...document.querySelectorAll('.k-cartel')];
const tablet = document.querySelector('.k-tablet');
const foto = document.querySelector('[data-foto]');
const amplia = matchMedia('(min-width: 1000px)');
let vivo = null;
let actual = 'vender';

function preguntar(id, foco) {
  actual = id;
  carteles.forEach((c) => {
    const si = c.dataset.id === id;
    c.setAttribute('aria-selected', si);
    c.tabIndex = si ? 0 : -1;
    document.getElementById(`r-${c.dataset.id}`).hidden = !si;
    if (si && foco) c.focus();
  });
  foto.src = `img/kioscos/${id}.webp`;
  foto.alt = `Pantalla del sistema: ${carteles.find((c) => c.dataset.id === id).textContent}`;
  if (vivo) vivo.contentWindow.location.hash = id;
}

carteles.forEach((c, i) => {
  c.addEventListener('click', () => preguntar(c.dataset.id));
  c.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!paso) return;
    e.preventDefault();
    preguntar(carteles[(i + paso + carteles.length) % carteles.length].dataset.id, true);
  });
});
document.querySelectorAll('[data-ir]').forEach((a) => a.addEventListener('click', () => preguntar(a.dataset.ir)));

// En pantallas grandes la tablet trae el sistema andando, no una foto. Se carga recién cuando está por verse.
if (amplia.matches && 'IntersectionObserver' in window) {
  const mira = new IntersectionObserver(([m]) => {
    if (!m.isIntersecting) return;
    mira.disconnect();
    const marco = document.createElement('iframe');
    marco.src = `/demos/kiosco/?solo=1#${actual}`;
    marco.title = 'El sistema de La Eskina, para probar';
    marco.addEventListener('load', () => { vivo = marco; marco.contentWindow.location.hash = actual; tablet.classList.add('viva'); }, { once: true });
    tablet.append(marco);
  }, { rootMargin: '500px' });
  mira.observe(tablet);
}

// "Armá el tuyo": el mensaje sale escrito con lo que quedó marcado.
document.querySelector('[data-kiosco]').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  const que = d.getAll('que');
  const nombre = d.get('nombre').trim();
  const mas = d.get('mas').trim();
  const lista = que.length > 1 ? `${que.slice(0, -1).join(', ')} y ${que.at(-1)}` : que[0];
  const a = document.createElement('a');
  a.href = linkWhatsapp([
    `Hola Veltic! Quiero un sistema para mi kiosco${nombre ? `, ${nombre}` : ''}.`,
    que.length === 10 ? 'Lo quiero con todo.' : lista ? `Necesito: ${lista}.` : '',
    mas ? `Además: ${mas}.` : '',
    '¿Cuánto saldría?',
  ].filter(Boolean).join(' '));
  a.target = '_blank';
  a.rel = 'noopener';
  a.click();
});
