import { iniciar, mostrarPedido, nombre, pesos } from '../veltic.js';

const $ = (s) => document.querySelector(s);
const forma = $('#comanda');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Precios de ejemplo. En la web de un cliente salen de su panel.
const BASE = { 10: 34000, 20: 58000, 40: 109000 };
const FACTOR = { 10: 0.7, 20: 1, 40: 1.8 };
const EXTRA = {
  relleno: { dulce: 0, frutilla: 4000, chocolate: 3500, limon: 3000 },
  arriba: { frutillas: 6500, macarons: 9000, bombones: 8000, granas: 0 },
};
const DECIR = {
  cobertura: { frutilla: 'crema de frutilla', crema: 'crema de vainilla', chocolate: 'chocolate', pistacho: 'crema de pistacho' },
  relleno: { dulce: 'dulce de leche', frutilla: 'crema y frutillas', chocolate: 'ganache de chocolate', limon: 'limón y crema' },
  arriba: { frutillas: 'frutillas', macarons: 'macarons', bombones: 'bombones y láminas de chocolate', granas: 'granas de colores' },
};
// Dónde cae el cartelito en la imagen de cada tamaño (fracciones del cuadro).
const CARTEL = /*CARTEL*/{"s20": {"x": 0.5, "y": 0.3081, "w": 0.2694, "h": 0.1149}, "s40": {"x": 0.5, "y": 0.1495, "w": 0.2743, "h": 0.1192}, "s10": {"x": 0.5, "y": 0.3081, "w": 0.2694, "h": 0.1149}};

const bolsa = new Map();
const elegido = () => Object.fromEntries(new FormData(forma));
const precioTorta = (e) => Math.round((BASE[e.porciones] + (EXTRA.relleno[e.relleno] + EXTRA.arriba[e.arriba]) * FACTOR[e.porciones]) / 500) * 500;
const precioTotal = (e) => precioTorta(e) + [...bolsa.values()].reduce((t, x) => t + x.valor * x.cant, 0);

/* La torta es una pila de imágenes transparentes: cuerpo, corte, cartel y adornos. */
const listas = new Map();
function traer(archivo) {
  if (!listas.has(archivo)) {
    const im = new Image();
    im.src = `img/${archivo}.webp`;
    listas.set(archivo, im.decode().then(() => im, () => im));
  }
  return listas.get(archivo);
}
let turno = 0;
let antes = {};
async function vestir(e) {
  const mio = ++turno;
  const t = `s${e.porciones}`;
  const quiere = { cuerpo: `cuerpo_${t}_${e.cobertura}`, corte: `corte_${t}_${e.relleno}`, cartel: `cartel_${t}`, arriba: `arriba_${t}_${e.arriba}` };
  const imgs = await Promise.all(Object.values(quiere).map(traer));
  if (mio !== turno) return;
  Object.keys(quiere).forEach((k, i) => {
    const caja = $(`#c-${k}`);
    if (caja.dataset.f === quiere[k]) return;
    caja.dataset.f = quiere[k];
    const im = imgs[i].cloneNode();
    im.alt = '';
    caja.replaceChildren(im);
    if (k === 'arriba' && !calmo && antes.arriba && antes.arriba !== e.arriba) {
      im.animate([{ transform: 'translateY(-13%)', opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: 'translateY(0)', easing: 'cubic-bezier(.3,0,.7,1)', offset: 0.55 }, { transform: 'translateY(-1.8%)', offset: 0.74 }, { transform: 'translateY(0)' }], { duration: 520, easing: 'cubic-bezier(.5,0,.9,.6)' });
    }
  });
  $('#torta').dataset.t = t;
  const c = CARTEL[t] || CARTEL.s20;
  Object.assign($('#cartel').style, { left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 88}%`, height: `${c.h * 84}%` });
  if (!calmo && antes.porciones) {
    const q = antes.porciones !== e.porciones ? 0.1 : antes.cobertura !== e.cobertura || antes.relleno !== e.relleno ? 0.045 : 0;
    if (q) $('#pila').animate([{ transform: `scale(${1 + q * 0.6},${1 - q})` }, { transform: `scale(${1 - q * 0.35},${1 + q * 0.5})`, offset: 0.45 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }
  antes = { ...e };
  escribirCartel(e.cartel);
  // Lo demás se baja tranquilo, para que el próximo toque sea instantáneo.
  (window.requestIdleCallback || setTimeout)(() => {
    for (const x of ['frutilla', 'crema', 'chocolate', 'pistacho']) traer(`cuerpo_${t}_${x}`);
    for (const x of ['dulce', 'frutilla', 'chocolate', 'limon']) traer(`corte_${t}_${x}`);
    for (const x of ['frutillas', 'macarons', 'bombones', 'granas']) traer(`arriba_${t}_${x}`);
  });
}

function escribirCartel(texto) {
  const caja = $('#cartel');
  const span = caja.firstElementChild;
  const t = texto.trim();
  span.textContent = t;
  $('#c-cartel').style.visibility = t ? '' : 'hidden';
  if (!t) return;
  let px = caja.clientHeight * 0.56;
  span.style.fontSize = `${px}px`;
  while (px > 7 && (span.scrollWidth > caja.clientWidth || span.offsetHeight > caja.clientHeight)) { px *= 0.94; span.style.fontSize = `${px}px`; }
}

/* Fecha: con 48 horas de anticipación; propone el primer sábado que se pueda. */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const minimo = new Date(); minimo.setDate(minimo.getDate() + 2);
const sabado = new Date(minimo); while (sabado.getDay() !== 6) sabado.setDate(sabado.getDate() + 1);
forma.dia.min = iso(minimo);
forma.dia.value = iso(sabado);
const fecha = (v) => (v ? new Date(`${v}T12:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') : 'coordinar');

function actualizar() {
  const e = elegido();
  $('#precio').textContent = pesos(precioTotal(e));
  const n = [...bolsa.values()].reduce((t, x) => t + x.cant, 0);
  $('#que').textContent = `Torta para ${e.porciones}${n ? ` y ${n} cosa${n > 1 ? 's' : ''} más` : ''}`;
  $('#torta').setAttribute('aria-label', `Torta para ${e.porciones} con cobertura de ${DECIR.cobertura[e.cobertura]}, relleno de ${DECIR.relleno[e.relleno]} y ${DECIR.arriba[e.arriba]} arriba`);
  return e;
}
forma.addEventListener('input', (ev) => {
  const e = actualizar();
  if (ev.target.name === 'cartel') escribirCartel(e.cartel); else if (ev.target.type === 'radio') vestir(e);
});
forma.addEventListener('submit', (ev) => ev.preventDefault());

$('#estante').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const x = bolsa.get(b.dataset.p) || { cant: 0, valor: Number(b.dataset.v) };
  x.cant += 1;
  bolsa.set(b.dataset.p, x);
  b.textContent = `Van ${x.cant}. Sumar otra`;
  if (/^Docena|^Media|^Choc|^Caja/.test(b.dataset.p) === false) b.textContent = `Van ${x.cant}`;
  b.classList.add('si');
  actualizar();
});

$('#pedir-ya').addEventListener('click', () => {
  const e = elegido();
  const total = precioTotal(e);
  mostrarPedido([
    `*Nuevo pedido para ${nombre()}*`,
    '',
    `*Torta para ${e.porciones}* ${pesos(precioTorta(e))}`,
    `Cobertura: ${DECIR.cobertura[e.cobertura]}`,
    `Relleno: ${DECIR.relleno[e.relleno]}`,
    `Arriba: ${DECIR.arriba[e.arriba]}`,
    e.cartel.trim() && `Cartelito: "${e.cartel.trim()}"`,
    ...[...bolsa].map(([n, x]) => `${x.cant} x ${n} ${pesos(x.valor * x.cant)}`),
    ' ',
    `Para el ${fecha(e.dia)}`,
    `*Total: ${pesos(total)}*`,
    `Seña: ${pesos(total / 2)}`,
  ].filter((l) => l !== '' && l !== undefined), 'Con todo lo que tenés que saber para hacerla, y sin que hayas contestado un solo mensaje. En tu web, este botón lo manda directo a tu WhatsApp.');
});

iniciar({ rubro: 'pastelerías', generico: 'Tu pastelería', pista: 'El nombre de tu pastelería' });
vestir(actualizar());
document.fonts?.ready.then(() => escribirCartel(forma.cartel.value));
addEventListener('resize', () => escribirCartel(forma.cartel.value));
