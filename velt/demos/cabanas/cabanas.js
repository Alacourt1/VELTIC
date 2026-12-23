import { iniciar, mostrarPedido, nombre, pesos } from '../veltic.js';

const $ = (s) => document.querySelector(s);
const valle = $('.valle');
const CABANAS = [
  { nombre: 'Espinillo', lugares: 2, precio: 95000 },
  { nombre: 'Algarrobo', lugares: 4, precio: 140000 },
  { nombre: 'Molle', lugares: 6, precio: 185000 },
];
const MINIMO = 2; // noches
const DIA = 864e5;
const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const sumar = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const noches = (a, b) => Math.round((b - a) / DIA);

// Noches ya reservadas: de ejemplo, pero siempre las mismas para cada cabaña y cada mes.
const ocupadas = CABANAS.map((_, i) => {
  let s = 91 + i * 377 + hoy.getMonth() * 53 + hoy.getFullYear();
  const azar = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const set = new Set();
  let d = sumar(hoy, 1 + Math.floor(azar() * 4));
  while (noches(hoy, d) < 170) {
    const largo = 2 + Math.floor(azar() * 5);
    for (let k = 0; k < largo; k += 1) set.add(iso(sumar(d, k)));
    d = sumar(d, largo + 3 + Math.floor(azar() * 7));
  }
  return set;
});

const estado = { cab: 1, llega: null, va: null, gente: 2, mes: new Date(hoy.getFullYear(), hoy.getMonth() + (hoy.getDate() > 18 ? 1 : 0), 1, 12) };
const libre = (d) => d >= hoy && !ocupadas[estado.cab].has(iso(d));
const tramoLibre = (a, b) => { for (let d = a; d < b; d = sumar(d, 1)) if (!libre(d)) return false; return true; };
const corto = (d) => d.toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
const largo = (d) => d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

function pintarMes() {
  const { mes, llega, va } = estado;
  $('#mes').textContent = mes.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }).replace(' de ', ' ');
  const meses = (mes.getFullYear() - hoy.getFullYear()) * 12 + mes.getMonth() - hoy.getMonth();
  $('#ant').disabled = meses <= 0;
  $('#sig').disabled = meses >= 4;
  const hueco = (mes.getDay() + 6) % 7;
  const dias = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  let h = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<i aria-hidden="true">${x}</i>`).join('') + '<i></i>'.repeat(hueco);
  for (let n = 1; n <= dias; n += 1) {
    const d = new Date(mes.getFullYear(), mes.getMonth(), n, 12);
    const esLlega = llega && +d === +llega;
    const esVa = va && +d === +va;
    // Con la llegada elegida se puede salir hasta el día en que entra el siguiente.
    const salida = llega && !va && d > llega && noches(llega, d) >= MINIMO && tramoLibre(llega, d);
    const sirve = libre(d) || salida || esLlega || esVa;
    const cl = [d < hoy && 'fuera', esLlega && 'llega', esLlega && !va && 'solo', esVa && 'va', llega && va && d > llega && d < va && 'rango'].filter(Boolean).join(' ');
    h += `<button type="button" data-d="${iso(d)}" class="${cl}" ${sirve ? '' : 'disabled'} aria-label="${largo(d)}${sirve ? '' : ', ocupado'}" ${esLlega || esVa ? 'aria-pressed="true"' : ''}>${n}</button>`;
  }
  $('#cal').innerHTML = h;
}

function pintar() {
  const c = CABANAS[estado.cab];
  estado.gente = Math.min(estado.gente, c.lugares);
  const { llega, va, gente } = estado;
  valle.dataset.cab = estado.cab;
  valle.dataset.cielo = llega && va ? 'noche' : 'dia';
  document.querySelectorAll('[name=cabana]').forEach((r) => { r.checked = Number(r.value) === estado.cab; });
  $('#personas').textContent = `${gente} ${gente > 1 ? 'personas' : 'persona'}`;
  $('#menos').disabled = gente <= 1;
  $('#mas').disabled = gente >= c.lugares;
  if (llega && va) {
    const n = noches(llega, va);
    $('#ayuda').textContent = llega.getMonth() === va.getMonth() ? `Del ${llega.getDate()} al ${corto(va)}` : `Del ${corto(llega)} al ${corto(va)}`;
    $('#que').textContent = `${n} noches en ${c.nombre}`;
    $('#precio').textContent = pesos(n * c.precio);
  } else {
    $('#ayuda').textContent = llega ? 'Ahora, el día que se van.' : 'Elegí el día que llegan.';
    $('#que').textContent = `${c.nombre}, la noche`;
    $('#precio').textContent = pesos(c.precio);
  }
  pintarMes();
}

$('#cal').addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = new Date(`${b.dataset.d}T12:00`);
  if (!estado.llega || estado.va || d <= estado.llega) { if (libre(d)) { estado.llega = d; estado.va = null; } }
  else if (noches(estado.llega, d) >= MINIMO && tramoLibre(estado.llega, d)) estado.va = d;
  else if (noches(estado.llega, d) < MINIMO) { $('#ayuda').textContent = `Mínimo ${MINIMO} noches. Elegí un día más.`; return; }
  else if (libre(d)) estado.llega = d;
  pintar();
  $(`#cal [data-d="${b.dataset.d}"]`)?.focus({ preventScroll: true });
});
const moverMes = (n) => { estado.mes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + n, 1, 12); pintarMes(); };
$('#ant').addEventListener('click', () => moverMes(-1));
$('#sig').addEventListener('click', () => moverMes(1));
$('#menos').addEventListener('click', () => { estado.gente -= 1; pintar(); });
$('#mas').addEventListener('click', () => { estado.gente += 1; pintar(); });

function elegir(i) {
  estado.cab = i;
  if (estado.llega && (!libre(estado.llega) || (estado.va && !tramoLibre(estado.llega, estado.va)))) { estado.llega = null; estado.va = null; }
  pintar();
}
$('#cartel').addEventListener('change', (ev) => { if (ev.target.name === 'cabana') elegir(Number(ev.target.value)); });
document.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => { elegir(Number(b.dataset.ir)); $('#reservar').scrollIntoView(); }));

$('#pedir').addEventListener('click', () => {
  const { llega, va, gente } = estado;
  const c = CABANAS[estado.cab];
  if (!llega || !va) {
    $('#ayuda').textContent = llega ? 'Te falta el día que se van.' : 'Primero elegí los días en el calendario.';
    $('#cal').scrollIntoView({ block: 'center' });
    return;
  }
  const n = noches(llega, va);
  mostrarPedido([
    `*Nueva reserva para ${nombre()}*`,
    `*Cabaña ${c.nombre}*`,
    `Llegan: ${largo(llega)}`,
    `Se van: ${largo(va)}`,
    `${n} noches, ${gente} ${gente > 1 ? 'personas' : 'persona'}`,
    ' ',
    `*Total: ${pesos(n * c.precio)}*`,
    `Seña para reservar: ${pesos(n * c.precio * 0.3)}`,
  ], 'Con las fechas, la cabaña y el total ya calculado. Vos solo confirmás. En tu web, este botón lo manda directo a tu WhatsApp.');
});

// Estrellas, siempre en el mismo lugar.
let e = 17; const a = () => { e = (e * 16807) % 2147483647; return e / 2147483647; };
$('#estrellas').innerHTML = [0, 1].map(() => `<g>${Array.from({ length: 70 }, () => `<circle cx="${(a() * 1600).toFixed(0)}" cy="${(a() ** 1.4 * 560).toFixed(0)}" r="${(0.7 + a() * 1.5).toFixed(1)}"/>`).join('')}</g>`).join('');
addEventListener('load', () => document.querySelectorAll('.foto .noche').forEach((im) => { im.src = `img/noche${im.dataset.n}.webp`; }));

iniciar({ rubro: 'cabañas', generico: 'Tus cabañas', pista: 'El nombre de tus cabañas' });
pintar();
