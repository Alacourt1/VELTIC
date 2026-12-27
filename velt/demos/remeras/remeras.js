import { iniciar, mostrarPedido, nombre, pesos } from '../veltic.js';

const $ = (s) => document.querySelector(s);
const REMERAS = [
  { id: 'sol', nombre: 'No molestar', precio: 18900, color: '#F0573D', osc: true, talles: 'S M L XL' },
  { id: 'vent', nombre: 'Ventilador', precio: 19900, color: '#F9DCCF', talles: 'S M L XL' },
  { id: 'repo', nombre: 'Reposera', precio: 18900, color: '#FFD75A', talles: 'S M L' },
  { id: 'gato', nombre: 'Gato al sol', precio: 19900, color: '#DCEFF8', talles: 'S M L XL' },
  { id: 'hama', nombre: 'Hamaca', precio: 21500, color: '#FABFA9', talles: 'M L XL' },
  { id: 'pers', nombre: 'Persiana baja', precio: 18900, color: '#FFEFC9', talles: 'S M L XL' },
].map((r) => ({ ...r, activa: true, talles: r.talles.split(' ') }));
const TALLES = { S: [50, 69], M: [53, 72], L: [56, 75], XL: [60, 78] };

// ---------- catálogo
const grilla = $('#grilla');
grilla.innerHTML = REMERAS.map((r) => `<button type="button" class="rem${r.osc ? ' osc' : ''}" data-id="${r.id}" style="--c:${r.color}"><img src="img/${r.id}.webp" alt="" width="900" height="1080" loading="lazy"><span class="txt"><b>${r.nombre}</b><span class="precio"></span></span></button>`).join('');
const tarjeta = (r) => grilla.querySelector(`[data-id=${r.id}]`);
function pintar(r) {
  const t = tarjeta(r);
  t.querySelector('.precio').textContent = r.activa ? pesos(r.precio) : 'Sin stock';
  t.classList.toggle('pausa', !r.activa);
  t.disabled = !r.activa;
}
REMERAS.forEach(pintar);

// ---------- ficha con talle y pedido
const ficha = $('#ficha');
grilla.addEventListener('click', (e) => {
  const b = e.target.closest('.rem');
  if (!b) return;
  const r = REMERAS.find((x) => x.id === b.dataset.id);
  let talle = r.talles.includes('M') ? 'M' : r.talles[0];
  ficha.style.setProperty('--c', r.color);
  ficha.innerHTML = `<div class="dos"><img src="img/${r.id}.webp" alt="Remera ${r.nombre}"><div class="d"><h3 id="f-n">${r.nombre}</h3><p class="pr">${pesos(r.precio)}</p><div class="botones" role="group" aria-label="Talle">${Object.keys(TALLES).map((t) => `<button type="button" data-t="${t}" aria-pressed="${t === talle}"${r.talles.includes(t) ? '' : ' disabled'}>${t}</button>`).join('')}</div><button class="btn" type="button" data-pedir>Pedir por WhatsApp</button></div></div><button class="x" type="button" data-x>Cerrar</button>`;
  ficha.showModal();
  ficha.onclick = (ev) => {
    const t = ev.target.closest('[data-t]');
    if (t) { talle = t.dataset.t; ficha.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', x === t)); }
    if (ev.target === ficha || ev.target.closest('[data-x]')) ficha.close();
    if (ev.target.closest('[data-pedir]')) {
      ficha.close();
      mostrarPedido([`*Pedido para ${nombre()}*`, '', `Hola! Quiero la remera *${r.nombre}*.`, `*Talle:* ${talle}`, `*Precio:* ${pesos(r.precio)}`, '', '¿Hacen envíos?'], 'El cliente elige la remera y el talle, y a vos te llega todo escrito. Se terminó el «precio por privado».');
    }
  };
});

// ---------- talles
const poner = (t) => {
  const [a, l] = TALLES[t];
  $('#tb').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === t));
  $('#md').innerHTML = `<path d="M94 170H206M94 160v20M206 160v20M252 40V276M242 40h20M242 276h20" stroke="#F0573D" stroke-width="5" fill="none"/><text x="150" y="158" text-anchor="middle">${a} cm</text><text x="262" y="228" transform="rotate(-90 262 228)" dy="26">${l} cm</text>`;
  $('#tm').textContent = `Talle ${t}: ${a} cm de ancho y ${l} de largo.`;
};
$('#tb').innerHTML = Object.keys(TALLES).map((t) => `<button type="button">${t}</button>`).join('');
$('#tb').addEventListener('click', (e) => e.target.closest('button') && poner(e.target.textContent));
poner('M');

// ---------- menú
const menu = (v) => { $('#lista').hidden = !v; $('#menu').setAttribute('aria-expanded', v); $('#menu').textContent = v ? 'Cerrar' : 'Menú'; };
$('#menu').addEventListener('click', () => menu($('#lista').hidden));
$('#lista').addEventListener('click', () => menu(false));

// ---------- panel: lo que se cambia acá se ve al instante en la web
const cifra = (n) => new Intl.NumberFormat('es-AR').format(n);
$('#filas').innerHTML = REMERAS.map((r) => `<div class="fila" data-id="${r.id}"><img src="img/${r.id}.webp" alt=""><b>${r.nombre}</b><label><input type="text" inputmode="numeric" value="${cifra(r.precio)}" aria-label="Precio de ${r.nombre}"></label><label class="llave"><input type="checkbox" checked aria-label="Mostrar ${r.nombre}"><i></i></label></div>`).join('');
$('#filas').addEventListener('input', (e) => {
  const r = REMERAS.find((x) => x.id === e.target.closest('.fila').dataset.id);
  if (e.target.type === 'checkbox') r.activa = e.target.checked;
  else {
    r.precio = Math.min(999999, Number(e.target.value.replace(/\D/g, '')) || 0);
    e.target.value = r.precio ? cifra(r.precio) : '';
  }
  pintar(r);
  const t = tarjeta(r); t.classList.remove('cambio'); void t.offsetWidth; t.classList.add('cambio');
});
$('#filas').addEventListener('focusin', (e) => {
  const r = REMERAS.find((x) => x.id === e.target.closest('.fila').dataset.id);
  tarjeta(r).scrollIntoView({ block: innerWidth < 900 ? 'start' : 'center', behavior: 'smooth' });
});
const panel = (v) => { $('#panel').hidden = !v; $('#abrir').hidden = v; document.body.classList.toggle('con-panel', v); if (v) $('#catalogo').scrollIntoView(); };
$('#abrir').addEventListener('click', () => panel(true));
$('#cerrar').addEventListener('click', () => { panel(false); $('#abrir').focus(); });

iniciar({ rubro: 'una marca de ropa', generico: 'siesta', pista: 'Nombre de tu marca', frase: 'Una web así sale $70.000.', bajada: 'Es un ejemplo para una marca de ropa.', invita: 'Probala con tu nombre' });
