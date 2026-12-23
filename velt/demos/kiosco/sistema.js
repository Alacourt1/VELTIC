import { iniciar, nombre, pesos } from '../veltic.js';
import { RUBROS, MEDIOS, DIAS, HORAS, nuevo, historial } from './datos.js';

const $ = (s, r = document) => r.querySelector(s);
const par = new URL(location.href).searchParams;
const AHORA0 = par.get('ahora') ? new Date(par.get('ahora')).getTime() : Date.now();
const inicio = Date.now();
const ahora = () => AHORA0 + (Date.now() - inicio);
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const llano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // para que “mani” encuentre “maní”
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const mismoDia = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const hora = (t) => new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
const fecha = (t) => `${new Date(t).getDate()}/${new Date(t).getMonth() + 1}`;
const cuando = (t) => { const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date(ahora()).setHours(0, 0, 0, 0)) / 864e5); return d === 0 ? 'hoy' : d === -1 ? 'ayer' : d === 1 ? 'mañana' : `el ${fecha(t)}`; };
const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);
const foto = (id, n = '') => `<img src="img/${/^n\d/.test(id) ? 'nuevo' : id}.webp" alt="${esc(n)}" width="300" height="337" ${n ? '' : 'aria-hidden="true"'} decoding="async">`;

/* ---------- Estado ---------- */
const LLAVE = 'vt-kiosco';
let S; let H = historial(ahora());
function cargar() {
  try { S = JSON.parse(localStorage.getItem(LLAVE)); } catch { S = null; }
  if (!S || S.version !== 3 || S.fecha !== new Date(ahora()).toDateString() || par.has('limpio')) S = nuevo(ahora());
  const primera = H.find((v) => mismoDia(v.t, ahora()));
  if (primera && S.caja.desde > primera.t) S.caja.desde = primera.t - 5 * 60000;
  S.gastos = S.gastos.filter((g) => g.t <= ahora());
}
const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(S)); } catch { /* sin espacio o en privado: la demo sigue igual */ } };
cargar();

let rol = par.get('rol') === 'empleado' ? 'empleado' : 'dueno';
let tk = new Map(); let libres = []; let medio = 'efectivo'; let paga = 0; let aQuien = ''; let busca = ''; let rubro = 'todos';
const f = { stock: 'todos', dias: 'hoy', quien: 'todos', medio: 'todos', cliente: 'luis', cuantas: 30, buscaStock: '' };
const prod = (id) => S.productos.find((p) => p.id === id);
const quienEsta = () => { const d = new Date(ahora()); return d.getDay() % 6 === 0 ? 'sofi' : d.getHours() < 15 ? 'maru' : 'nico'; };
const persona = (id) => S.empleados.find((e) => e.id === id)?.nombre || 'Vos';
const vendio = (id) => (S.empleados.some((e) => e.id === id) ? `Vendió ${esc(persona(id))}` : 'Vendiste vos');
const deuda = (c) => suma(c.movs, (m) => m.monto);

/* ---------- Cuentas ---------- */
const ventas = () => [...H, ...S.ventas].map((v) => (S.anuladas.includes(v.n) ? { ...v, anulada: true } : v));
const validas = () => ventas().filter((v) => !v.anulada);
const deHoy = () => validas().filter((v) => mismoDia(v.t, ahora()));
const total = (l) => suma(l, (v) => v.total);
const ganancia = (l) => suma(l, (v) => suma(v.items, (i) => (i.precio - i.costo) * i.cant) - (v.desc || 0));
let ritmo;
function medirRitmo() {
  const desde = ahora() - 14 * 864e5; ritmo = {};
  validas().filter((v) => v.t > desde).forEach((v) => v.items.forEach((i) => { ritmo[i.id] = (ritmo[i.id] || 0) + i.cant / 14; }));
}
const alcanza = (p) => { const r = ritmo[p.id] || 0.05; return p.stock / r; };
const seAcaba = (p) => { const d = alcanza(p); if (p.stock <= 0) return 'No queda'; if (d < 1) return 'Se termina hoy'; if (d < 2) return 'Se termina mañana'; if (d < 7) { const x = new Date(ahora() + Math.floor(d) * 864e5); return `Llega hasta el ${DIAS[x.getDay()]}`; } return d > 45 ? 'Más de un mes' : `Para ${Math.round(d)} días`; };
const falta = (p) => p.stock <= p.min || alcanza(p) < 2.5;
const pedirDe = (p) => { const v = S.proveedores.find((x) => x.id === p.prov)?.pasa.length || 1; return Math.max(6, Math.ceil(((ritmo[p.id] || 0.3) * (7 / v + 2.5) - p.stock) / 6) * 6); };
const pasados = () => { const t = new Date(ahora()); t.setDate(t.getDate() - 7); const l = validas().filter((v) => mismoDia(v.t, t)); return { todos: l, hasta: l.filter((v) => v.t <= t.getTime()) }; };
function efectivoEsperado() {
  const d = S.caja.desde; const v = validas().filter((x) => x.t >= d && x.medio === 'efectivo');
  const cobros = suma(S.clientes, (c) => -suma(c.movs.filter((m) => m.t >= d && m.monto < 0 && m.medio === 'efectivo'), (m) => m.monto));
  const g = suma(S.gastos.filter((x) => x.t >= d), (x) => x.monto);
  return { inicial: S.caja.inicial, ventas: total(v), cobros, gastos: g, total: S.caja.inicial + total(v) + cobros - g };
}

/* ---------- Ticket ---------- */
function promosDe() {
  const out = []; const c = (id) => tk.get(id) || 0;
  S.promos.filter((p) => p.activa).forEach((p) => {
    const normal = suma(p.prod, (id) => prod(id)?.precio || 0) * p.cant;
    const n = Math.min(...p.prod.map((id) => Math.floor(c(id) / p.cant)));
    if (n > 0 && normal > p.precio) out.push({ id: p.id, nombre: nombrePromo(p), n, desc: n * (normal - p.precio) });
  });
  return out;
}
const nombrePromo = (p) => (p.tipo === 'combo' ? p.prod.map((id) => prod(id)?.nombre.replace(/ [\d,]+[\s\u00a0].*$/, '')).join(' + ') : `${p.cant} × ${prod(p.prod[0])?.nombre}`);
const subtotal = () => suma([...tk], ([id, n]) => prod(id).precio * n) + suma(libres, (l) => l.monto);
const cuantos = () => suma([...tk], ([, n]) => n) + libres.length;
const aCobrar = () => subtotal() - suma(promosDe(), (p) => p.desc);

function sumar(id, desde) {
  const p = prod(id); const hay = tk.get(id) || 0;
  if (hay >= p.stock) { avisar(`No hay más ${p.nombre.toLowerCase()} en el stock.`); return; }
  tk.set(id, hay + 1); paga = 0;
  if (desde && !calmo) volar(desde, id);
  pintarTicket(); marcarGondola();
}
function restar(id) { const n = (tk.get(id) || 0) - 1; if (n > 0) tk.set(id, n); else tk.delete(id); paga = 0; pintarTicket(); marcarGondola(); }
function vaciar() { tk = new Map(); libres = []; paga = 0; aQuien = ''; medio = 'efectivo'; }

function cobrar() {
  if (!cuantos()) return;
  if (medio === 'fiado' && !aQuien) { avisar('Elegí a quién se lo anotás.'); $('#a-quien')?.focus(); return; }
  const promos = promosDe(); const desc = suma(promos, (p) => p.desc); const tot = aCobrar();
  const items = [...tk].map(([id, cant]) => { const p = prod(id); return { id, cant, precio: p.precio, costo: p.costo }; }).concat(libres.map((l) => ({ id: null, nombre: l.que, cant: 1, precio: l.monto, costo: Math.round(l.monto * 0.7) })));
  const v = { t: ahora(), n: 4100 + H.length + S.ventas.length, items, desc, total: tot, medio, quien: rol === 'dueno' ? 'vos' : quienEsta(), cliente: medio === 'fiado' ? aQuien : null };
  S.ventas.push(v);
  const bajo = [];
  tk.forEach((cant, id) => { const p = prod(id); const antes = p.stock; p.stock -= cant; bajo.push([p, antes]); S.movStock.push({ t: v.t, id, cant: -cant, por: 'Venta' }); });
  promos.forEach((x) => { S.promos.find((p) => p.id === x.id).usos += x.n; });
  const cli = S.clientes.find((c) => c.id === aQuien);
  if (cli && medio === 'fiado') cli.movs.push({ t: v.t, que: items.slice(0, 3).map((i) => (i.id ? prod(i.id).nombre : i.nombre)).join(', '), monto: tot });
  const vuelto = medio === 'efectivo' && paga > tot ? paga - tot : 0; const conQue = medio;
  medirRitmo(); vaciar(); guardar();
  const hechos = [
    ...bajo.slice(0, 3).map(([p, antes]) => `<li>${foto(p.id)}<span><b>${esc(p.nombre)}</b> El stock pasó de ${antes} a ${p.stock}.${falta(p) ? ' <em>Hay que pedir.</em>' : ''}</span></li>`),
    conQue === 'fiado' ? `<li class="ic">${IC.fiado}<span><b>${esc(cli.nombre)}</b> Ahora te debe ${pesos(deuda(cli))}.</span></li>`
      : `<li class="ic">${IC.caja}<span><b>${conQue === 'efectivo' ? 'Caja' : MEDIOS[conQue]}</b> Entraron ${pesos(tot)}.</span></li>`,
    `<li class="ic">${IC.empleados}<span><b>${vendio(v.quien)}</b> Quedó a su nombre, a las ${hora(v.t)}.</span></li>`,
  ];
  abrir(`<h2>${vuelto ? `Dale ${pesos(vuelto)} de vuelto` : conQue === 'fiado' ? 'Anotado' : 'Cobrado'}</h2><p class="gde">Venta de ${pesos(tot)}${desc ? `, con ${pesos(desc)} de promo` : ''}.</p><p class="mini">Y sin que hagas nada más:</p><ul class="hechos">${hechos.join('')}</ul><div class="acc"><button class="btn" data-a="cerrar-hoja" autofocus>Siguiente cliente</button></div>`, 'listo');
  pintar();
}

/* ---------- Iconos ---------- */
const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  vender: ic('<path d="M4 10h16l-1.4 10H5.400zM8 10V6.500a4 4 0 0 1 8 0V10"/>'), fiado: ic('<path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M10 8h5M10 12h5M10 16h3M3.500 7H6M3.500 12H6M3.500 17H6"/>'),
  caja: ic('<path d="M3 7h18v11H3zM3 11h2.500M18.500 14H21"/><circle cx="12" cy="12.500" r="2.600"/>'), hoy: ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800"/>'),
  ventas: ic('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>'), stock: ic('<path d="M3 13h8v7H3zM13 13h8v7h-8zM8 4h8v7H8zM6 13v2.500M17 13v2.500M12 4v2.500"/>'),
  proveedores: ic('<path d="M3 6h11v10H3zM14 9.500h4l3 3.200V16h-7z"/><circle cx="7.500" cy="17.500" r="1.900"/><circle cx="17.500" cy="17.500" r="1.900"/>'), promos: ic('<path d="M12 3h8v8l-9.500 9.500-8-8z"/><circle cx="16" cy="7.500" r="1.300"/>'),
  reportes: ic('<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>'), empleados: ic('<circle cx="12" cy="8" r="3.600"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>'), mas: ic('<circle cx="5.500" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="18.500" cy="12" r="1.200"/>'),
  lector: ic('<path d="M4 7V5h3M20 7V5h-3M4 17v2h3M20 17v2h-3M7 9v6M10 9v6M12.500 9v6M15 9v6M17 9v6"/>'),
};
const SECCIONES = [['vender', 'Vender', 1], ['fiado', 'Fiado', 1], ['caja', 'Caja', 1], ['hoy', 'Hoy', 0], ['ventas', 'Ventas', 0], ['stock', 'Stock', 0], ['proveedores', 'Proveedores', 0], ['promos', 'Promos', 0], ['reportes', 'Reportes', 0], ['empleados', 'Empleados', 0]];
const visibles = () => SECCIONES.filter((s) => rol === 'dueno' || s[2]);
const vista = () => { const v = location.hash.slice(1).split('/')[0]; return visibles().some((s) => s[0] === v) ? v : 'vender'; };
const cabeza = (pregunta, respuesta, acc = '') => `<header class="cabeza"><div><h1>${pregunta}</h1><p>${respuesta}</p></div>${acc ? `<div class="acc">${acc}</div>` : ''}</header>`;
const angosta = matchMedia('(max-width: 560px)');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Vender ---------- */
const filtrados = () => { const q = llano(busca.trim()); return S.productos.filter((p) => (rubro === 'todos' || p.rubro === rubro) && (!q || llano(p.nombre).includes(q) || p.codigo.includes(q))); };
const promoDe = (id) => S.promos.find((p) => p.activa && p.prod.includes(id));
function gondola() {
  const l = filtrados(); if (!l.length) return `<p class="vacio">No hay nada con “${esc(busca)}”. Probá con otra palabra o usá Monto libre.</p>`;
  return Object.entries(RUBROS).map(([r, n]) => {
    const ps = l.filter((p) => p.rubro === r).sort((a, b) => b.sale - a.sale); if (!ps.length) return '';
    return `<section class="estante"><h2>${n}</h2><div class="tabla">${ps.map((p) => {
      const pr = promoDe(p.id); const n2 = tk.get(p.id) || 0;
      return `<button class="prod${p.stock <= 0 ? ' sin' : ''}" data-a="sumar" data-id="${p.id}" ${p.stock <= 0 ? 'disabled' : ''} aria-label="Sumar ${esc(p.nombre)}, ${pesos(p.precio)}">
        <span class="pic">${foto(p.id)}${n2 ? `<b class="n">${n2}</b>` : ''}${pr ? `<i class="of">${pr.tipo === 'combo' ? 'Combo' : `${pr.cant} × ${pesos(pr.precio)}`}</i>` : ''}${p.stock <= 0 ? '<i class="po">No queda</i>' : falta(p) ? `<i class="po">Quedan ${p.stock}</i>` : ''}</span>
        <span class="tag"><small>${esc(p.nombre)}</small><b>${pesos(p.precio)}</b></span></button>`;
    }).join('')}</div></section>`;
  }).join('');
}
const vVender = () => `<div class="vender"><div class="mostrador">
  <div class="barra"><label class="buscar"><input id="buscar" type="search" placeholder="${angosta.matches ? 'Buscar' : 'Buscá o pasá el lector'}" value="${esc(busca)}" autocomplete="off" aria-label="Buscar por nombre o código de barras"></label><button class="btn gris" data-a="lector">${IC.lector}<span>Simular lector</span></button><button class="btn gris" data-a="libre"><span>Monto libre</span></button></div>
  <div class="chips" role="group" aria-label="Rubros">${[['todos', 'Todo'], ...Object.entries(RUBROS)].map(([k, n]) => `<button class="chip" data-a="rubro" data-id="${k}" aria-pressed="${rubro === k}">${n}</button>`).join('')}</div>
  <div id="gondola">${gondola()}</div></div>
  <aside class="ticket" id="ticket" aria-label="Ticket"></aside></div>`;
function pintarTicket() {
  const el = $('#ticket'); if (!el) return; const n = cuantos(); const tot = aCobrar(); const pr = promosDe(); const abierto = el.classList.contains('abierto');
  const billetes = [tot, ...[5000, 10000, 20000, 50000].filter((b) => b > tot)].slice(0, 4);
  el.innerHTML = `<button class="tk-res" data-a="abrir-ticket" aria-expanded="${abierto}" ${n ? '' : 'disabled'}><span>${n ? pl(n, 'producto', 'productos') : 'El ticket está vacío'}</span><b>${pesos(tot)}</b></button>
  <div class="papel"><header><b data-nombre>${esc(nombre())}</b><span>${cuando(ahora())}, ${hora(ahora())}<br>Atiende ${rol === 'dueno' ? 'el dueño' : esc(persona(quienEsta()))}</span></header>
  ${n ? `<ul>${[...tk].map(([id, c]) => { const p = prod(id); return `<li><span class="q"><button data-a="restar" data-id="${id}" aria-label="Sacar uno de ${esc(p.nombre)}">−</button><b>${c}</b><button data-a="sumar" data-id="${id}" aria-label="Sumar otro ${esc(p.nombre)}">+</button></span><span>${esc(p.nombre)}</span><b>${pesos(p.precio * c)}</b></li>`; }).join('')}${libres.map((l, i) => `<li><span class="q"><button data-a="sacar-libre" data-id="${i}" aria-label="Sacar ${esc(l.que)}">−</button><b>1</b></span><span>${esc(l.que)}</span><b>${pesos(l.monto)}</b></li>`).join('')}${pr.map((x) => `<li class="promo"><span>Promo</span><span>${esc(x.nombre)}</span><b>−${pesos(x.desc)}</b></li>`).join('')}</ul>`
    : '<p class="vacio">Tocá un producto de la góndola y aparece acá.</p>'}
  <p class="tot"><span>Total</span><b>${pesos(tot)}</b></p>
  <div class="medios" role="group" aria-label="Cómo paga">${Object.entries(MEDIOS).map(([k, m]) => `<button data-a="medio" data-id="${k}" aria-pressed="${medio === k}">${m}</button>`).join('')}</div>
  ${!n ? '' : medio === 'efectivo' ? `<div class="paga"><span>Paga con</span><div>${billetes.map((b, i) => `<button data-a="paga" data-id="${b}" aria-pressed="${paga === b}">${i ? pesos(b) : 'Justo'}</button>`).join('')}</div>${paga > tot ? `<p>Vuelto <b>${pesos(paga - tot)}</b></p>` : ''}</div>`
    : medio === 'fiado' ? `<label class="paga"><span>¿A quién se lo anotás?</span><select id="a-quien"><option value="">Elegí</option>${S.clientes.map((c) => `<option value="${c.id}" ${aQuien === c.id ? 'selected' : ''}>${esc(c.nombre)}, debe ${pesos(deuda(c))}</option>`).join('')}</select></label>` : ''}
  <button class="btn cobrar" data-a="cobrar" ${n ? '' : 'disabled'}>${medio === 'fiado' ? 'Anotar' : 'Cobrar'} ${n ? pesos(tot) : ''}</button></div>`;
}
function marcarGondola() { const g = $('#gondola'); if (g) g.innerHTML = gondola(); }
function volar(de, id) {
  const a = de.getBoundingClientRect(); const t = $('#ticket'); if (!t || !a.width) return; const b = (innerWidth < 900 ? $('.tk-res', t) : $('.papel', t)).getBoundingClientRect();
  const im = document.createElement('img'); im.src = `img/${id}.webp`; im.className = 'vuela'; im.alt = ''; im.style.cssText = `left:${a.left + a.width / 2 - 50}px;top:${a.top}px`; document.body.append(im);
  const dx = b.left + Math.min(90, b.width / 2) - (a.left + a.width / 2); const dy = b.top + Math.min(130, b.height / 2) - a.top - 60;
  im.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.5}px,${Math.min(dy * 0.5, 0) - 60}px) scale(.8) rotate(-8deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.28) rotate(6deg)`, opacity: 0.2 }], { duration: 430, easing: 'cubic-bezier(.4,.1,.3,1)' }).onfinish = () => im.remove();
}
let audio;
function bip() { try { audio ||= new AudioContext(); const o = audio.createOscillator(); const g = audio.createGain(); o.frequency.value = 2100; o.type = 'square'; g.gain.setValueAtTime(0.05, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.09); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.1); } catch { /* sin sonido */ } }
let leyendo = false;
async function lector() {
  if (leyendo) return; leyendo = true; const c = $('#buscar'); const op = S.productos.filter((p) => p.stock > (tk.get(p.id) || 0)); const p = op[Math.floor(Math.random() * op.length)];
  for (let i = 1; i <= p.codigo.length; i++) { c.value = p.codigo.slice(0, i); await new Promise((r) => setTimeout(r, calmo ? 0 : 26)); }
  bip(); await new Promise((r) => setTimeout(r, 160)); c.value = ''; busca = ''; leyendo = false; sumar(p.id); avisar(`El lector leyó ${p.codigo}: ${p.nombre}.`);
}

/* ---------- Fiado ---------- */
const estadoDe = (c) => { const d = deuda(c); if (d <= 0) return ['Al día', 'ok']; const n = Math.round((new Date(c.vence).setHours(0, 0, 0, 0) - new Date(ahora()).setHours(0, 0, 0, 0)) / 864e5); return n < 0 ? [`Venció hace ${pl(-n, 'día', 'días')}`, 'mal'] : n === 0 ? ['Vence hoy', 'ojo'] : n <= 2 ? [`Vence ${n === 1 ? 'mañana' : `el ${DIAS[new Date(c.vence).getDay()]}`}`, 'ojo'] : [`Vence el ${fecha(c.vence)}`, '']; };
function vFiado() {
  const cs = [...S.clientes].sort((a, b) => a.vence - b.vence || deuda(b) - deuda(a)); const deben = cs.filter((c) => deuda(c) > 0); const venc = deben.filter((c) => estadoDe(c)[1] === 'mal'); const c = cs.find((x) => x.id === f.cliente) || cs[0]; let ac = 0;
  return cabeza('¿Quién te debe?', deben.length ? `Te deben <b>${pesos(suma(deben, deuda))}</b> entre ${pl(deben.length, 'cliente', 'clientes')}. ${venc.length ? `${venc.map((x) => esc(x.nombre)).join(' y ')} ${venc.length > 1 ? 'están vencidos' : 'se pasó de fecha'}.` : 'Nadie se pasó de fecha.'}` : 'Nadie te debe nada.', '<button class="btn" data-a="nuevo-cliente">Nuevo cliente</button>') + `<div class="libreta"><ul class="deudores">${cs.map((x) => { const e = estadoDe(x); return `<li><button data-a="cliente" data-id="${x.id}" aria-current="${x.id === c.id}"><span><b>${esc(x.nombre)}</b><i class="est ${e[1]}">${e[0]}</i></span><strong>${pesos(Math.max(0, deuda(x)))}</strong></button></li>`; }).join('')}</ul>
  <section class="hojita" aria-label="Cuenta de ${esc(c.nombre)}"><header><div><h2>${esc(c.nombre)}</h2><p>${esc(c.nota) || 'Sin notas.'}</p></div><strong>${pesos(Math.max(0, deuda(c)))}</strong></header><ol>${c.movs.map((m) => { ac += m.monto; return `<li class="${m.monto < 0 ? 'pago' : ''}"><time>${fecha(m.t)}</time><span>${esc(m.que)}</span><b>${m.monto < 0 ? '−' : ''}${pesos(Math.abs(m.monto))}</b><small>${pesos(Math.max(0, ac))}</small></li>`; }).join('')}</ol><div class="acc"><button class="btn" data-a="cobrar-fiado" data-id="${c.id}" ${deuda(c) > 0 ? '' : 'disabled'}>Registrar un pago</button><button class="btn gris" data-a="anotar" data-id="${c.id}">Anotar algo más</button></div></section></div>`;
}

/* ---------- Caja ---------- */
function vCaja() {
  const e = efectivoEsperado(); const c = S.caja; const due = rol === 'dueno'; const ult = S.cierres.slice(0, 6);
  const movs = [...validas().filter((v) => v.t >= c.desde && v.medio === 'efectivo').map((v) => [v.t, `Venta de ${persona(v.quien)}`, v.total]), ...S.gastos.filter((g) => g.t >= c.desde).map((g) => [g.t, g.que, -g.monto]), ...S.clientes.flatMap((x) => x.movs.filter((m) => m.t >= c.desde && m.monto < 0 && m.medio === 'efectivo').map((m) => [m.t, `${x.nombre} pagó fiado`, -m.monto]))].sort((a, b) => b[0] - a[0]).slice(0, 8);
  const conDif = ult.filter((x) => x.dif < 0).length;
  const resp = c.abierta ? (due ? `Abierta desde las ${hora(c.desde)}. Tiene que haber <b>${pesos(e.total)}</b>${conDif ? `. En los últimos ${ult.length} cierres faltó plata ${conDif === 1 ? 'una vez' : `${conDif} veces`}.` : '.'}` : `Abierta desde las ${hora(c.desde)}. Al cerrar, contás los billetes sin ver cuánto tendría que haber.`) : 'La caja está cerrada.';
  return cabeza('¿Está toda la plata?', resp, c.abierta ? '<button class="btn" data-a="cerrar-caja">Cerrar la caja</button><button class="btn gris" data-a="gasto">Anotar un gasto</button>' : '<button class="btn" data-a="abrir-caja">Abrir la caja</button>') + `<div class="dos">
  ${due && c.abierta ? `<section class="bloque"><h2>De dónde sale</h2><dl class="cuenta"><div><dt>Con lo que abrió</dt><dd>${pesos(e.inicial)}</dd></div><div><dt>Ventas en efectivo</dt><dd>+ ${pesos(e.ventas)}</dd></div><div><dt>Pagos de fiado</dt><dd>+ ${pesos(e.cobros)}</dd></div><div><dt>Gastos</dt><dd>− ${pesos(e.gastos)}</dd></div><div class="fin"><dt>Tiene que haber</dt><dd>${pesos(e.total)}</dd></div></dl></section>` : ''}
  ${c.abierta ? `<section class="bloque"><h2>Lo último que pasó</h2><ul class="lista">${movs.map((m) => `<li><time>${hora(m[0])}</time><span>${esc(m[1])}</span><b class="${m[2] < 0 ? 'men' : ''}">${m[2] < 0 ? '−' : '+'} ${pesos(Math.abs(m[2]))}</b></li>`).join('') || '<li><span>Todavía no hubo movimientos.</span></li>'}</ul></section>` : ''}
  ${due ? `<section class="bloque"><h2>Cómo cerró antes</h2><ul class="lista">${ult.map((x) => `<li><time>${cuando(x.t)}, ${hora(x.t)}</time><span>${esc(persona(x.quien))}</span><b class="${x.dif < 0 ? 'mal' : x.dif > 0 ? 'ojo' : 'ok'}">${x.dif === 0 ? 'Justo' : x.dif < 0 ? `Faltó ${pesos(-x.dif)}` : `Sobró ${pesos(x.dif)}`}</b></li>`).join('')}</ul></section>` : ''}</div>`;
}

/* ---------- Hoy ---------- */
function barrasHora() {
  const h = deHoy(); const p = pasados().todos; const por = (l, x) => total(l.filter((v) => new Date(v.t).getHours() === x)); const a = HORAS.map((x) => por(h, x)); const b = HORAS.map((x) => por(p, x)); const M = Math.max(...a, ...b, 1); const dia = DIAS[new Date(ahora()).getDay()];
  return `<figure class="horas"><div class="barras">${HORAS.map((x, i) => `<div title="A las ${x}: ${pesos(a[i])} hoy, ${pesos(b[i])} el ${dia} pasado"><div><i class="antes" style="height:${(b[i] / M) * 100}%"></i><i class="hoy" style="height:${(a[i] / M) * 100}%"></i></div><span>${x % 2 ? '' : x}</span></div>`).join('')}</div><figcaption><i class="hoy"></i>Hoy <i class="antes"></i>El ${dia} pasado</figcaption></figure>`;
}
function vHoy() {
  const h = deHoy(); const p = pasados().hasta; const t = total(h); const dif = p.length ? Math.round((t / Math.max(1, total(p)) - 1) * 100) : 0; const g = ganancia(h); const dia = DIAS[new Date(ahora()).getDay()]; const f1 = S.productos.filter(falta).sort((a, b) => alcanza(a) - alcanza(b)); const deben = S.clientes.filter((c) => deuda(c) > 0); const venc = deben.filter((c) => estadoDe(c)[1] === 'mal'); const e = efectivoEsperado();
  const por = Object.entries(h.reduce((o, v) => { o[v.quien] = (o[v.quien] || 0) + v.total; return o; }, {})).sort((a, b) => b[1] - a[1]); const mas = {}; h.forEach((v) => v.items.forEach((i) => { if (i.id) mas[i.id] = (mas[i.id] || 0) + i.cant; })); const top = Object.entries(mas).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return `<div class="preguntas">
  <section class="pg grande"><h2>¿Cuánto vendí hoy?</h2><p class="num">${pesos(t)}</p><p>En ${pl(h.length, 'venta', 'ventas')}, ${dif >= 0 ? `<b>${dif}% más</b>` : `<b class="mal">${-dif}% menos</b>`} que el ${dia} pasado a esta hora.</p>${barrasHora()}</section>
  <a class="pg" href="#reportes"><h2>¿Y cuánto me queda?</h2><p class="num">${pesos(g)}</p><p>De cada $100 que vendés, ${Math.round((g / Math.max(1, t)) * 100)} son ganancia.</p></a>
  <a class="pg falta" href="#stock/falta"><h2>¿Qué me falta?</h2><ul>${f1.slice(0, 4).map((x) => `<li>${foto(x.id)}<span><b>${esc(x.nombre)}</b>${seAcaba(x)}. Quedan ${x.stock}.</span></li>`).join('') || '<li><span>Nada. Está todo cubierto.</span></li>'}</ul></a>
  <a class="pg" href="#fiado"><h2>¿Quién me debe?</h2><p class="num">${pesos(suma(deben, deuda))}</p><p>${pl(deben.length, 'cliente', 'clientes')}. ${venc.length ? `${esc(venc[0].nombre)} se pasó de fecha.` : 'Todos en fecha.'}</p></a>
  <a class="pg" href="#caja"><h2>¿Está toda la plata?</h2><p class="num">${S.caja.abierta ? pesos(e.total) : 'Cerrada'}</p><p>${S.caja.abierta ? 'Es lo que tiene que haber en la caja ahora.' : 'Abrila para empezar a vender en efectivo.'}</p></a>
  <a class="pg" href="#ventas"><h2>¿Quién vendió?</h2><ul class="lista">${por.map(([q, m]) => `<li><span>${esc(persona(q))}</span><b>${pesos(m)}</b></li>`).join('')}</ul></a>
  <a class="pg mas" href="#reportes"><h2>¿Qué sale más?</h2><ol>${top.map(([id, n]) => `<li>${foto(id)}<b>${n}</b><span>${esc(prod(id).nombre)}</span></li>`).join('')}</ol></a></div>`;
}

/* ---------- Ventas ---------- */
const DIASF = { hoy: 'Hoy', ayer: 'Ayer', siete: '7 días', mes: '30 días' };
const enRango = (v, r) => { const d = new Date(ahora()); if (r === 'hoy') return mismoDia(v.t, d); if (r === 'ayer') { d.setDate(d.getDate() - 1); return mismoDia(v.t, d); } return v.t > ahora() - (r === 'siete' ? 7 : 30) * 864e5; };
const resumen = (v) => v.items.map((i) => `${i.cant > 1 ? `${i.cant} ` : ''}${i.id ? prod(i.id).nombre : i.nombre}`).join(', ');
function vVentas() {
  const l = ventas().filter((v) => enRango(v, f.dias) && (f.quien === 'todos' || v.quien === f.quien) && (f.medio === 'todos' || v.medio === f.medio)).reverse(); const ok = l.filter((v) => !v.anulada);
  const op = (n, a, o) => `<label><span>${n}</span><select data-f="${a}">${o.map(([k, t]) => `<option value="${k}" ${f[a] === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  return cabeza('¿Quién vendió qué?', ok.length ? `${pl(ok.length, 'venta', 'ventas')} por <b>${pesos(total(ok))}</b>. En promedio, cada una fue de ${pesos(total(ok) / ok.length)}.` : 'No hay ventas con esos filtros.', '<button class="btn gris" data-a="csv">Bajar a Excel</button>') + `<div class="filtros"><div class="chips" role="group" aria-label="Días">${Object.entries(DIASF).map(([k, n]) => `<button class="chip" data-a="dias" data-id="${k}" aria-pressed="${f.dias === k}">${n}</button>`).join('')}</div>${op('Vendió', 'quien', [['todos', 'Todos'], ...S.empleados.map((e) => [e.id, e.nombre]), ['vos', 'Vos']])}${op('Pagó con', 'medio', [['todos', 'Todo'], ...Object.entries(MEDIOS)])}</div>
  <ul class="filas ventas">${l.slice(0, f.cuantas).map((v) => `<li class="${v.anulada ? 'anulada' : ''}"><button data-a="ver-venta" data-id="${v.n}"><time>${f.dias === 'hoy' || f.dias === 'ayer' ? hora(v.t) : `${fecha(v.t)}, ${hora(v.t)}`}</time><span class="que">${esc(resumen(v))}</span><span class="quien">${esc(persona(v.quien))}</span><span class="med">${v.anulada ? 'Anulada' : MEDIOS[v.medio]}</span><b>${pesos(v.total)}</b></button></li>`).join('')}</ul>${l.length > f.cuantas ? '<button class="btn gris centro" data-a="mas-ventas">Ver más</button>' : ''}`;
}
function verVenta(n) {
  const v = ventas().find((x) => x.n === Number(n)); if (!v) return;
  abrir(`<h2>Venta ${v.n}</h2><p class="gde">${cuando(v.t)}, ${hora(v.t)}. ${vendio(v.quien)}. ${v.medio === 'fiado' ? 'Quedó fiado' : `Pagó con ${MEDIOS[v.medio].toLowerCase()}`}.</p><ul class="lista grande">${v.items.map((i) => `<li><span>${i.cant} × ${esc(i.id ? prod(i.id).nombre : i.nombre)}</span><b>${pesos(i.cant * i.precio)}</b></li>`).join('')}${v.desc ? `<li><span>Promo</span><b>−${pesos(v.desc)}</b></li>` : ''}<li class="fin"><span>Total</span><b>${pesos(v.total)}</b></li></ul><div class="acc"><button class="btn gris" data-a="cerrar-hoja">Cerrar</button>${v.anulada ? '' : `<button class="btn rojo" data-a="anular" data-id="${v.n}">Anular y devolver al stock</button>`}</div>`);
}

/* ---------- Stock ---------- */
const deStock = () => { const q = llano(f.buscaStock.trim()); return S.productos.filter((p) => (f.stock === 'todos' || (f.stock === 'falta' ? falta(p) : p.rubro === f.stock)) && (!q || llano(p.nombre).includes(q) || p.codigo.includes(q))).sort((a, b) => alcanza(a) - alcanza(b)); };
const filasStock = () => deStock().map((p) => `<tr class="${falta(p) ? 'falta' : ''}"><th scope="row">${foto(p.id)}<span><b>${esc(p.nombre)}</b><small>${p.codigo}</small></span></th><td data-t="Quedan"><span class="nivel"><b>${p.stock}</b><i><u style="width:${Math.min(100, (p.stock / (p.min * 2.4)) * 100)}%"></u><s style="left:${100 / 2.4}%"></s></i></span></td><td data-t="Alcanza">${seAcaba(p)}</td><td data-t="Costo" class="d">${pesos(p.costo)}</td><td data-t="Precio" class="d"><b>${pesos(p.precio)}</b></td><td data-t="Ganás" class="d">${Math.round((1 - p.costo / p.precio) * 100)}%</td><td><button class="btn gris chico" data-a="ajustar" data-id="${p.id}">Ajustar</button></td></tr>`).join('') || `<tr class="nada"><td colspan="7">No hay ningún producto así en el stock.</td></tr>`;
function vStock() {
  if (location.hash === '#stock/falta') f.stock = 'falta';
  const ff = S.productos.filter(falta); const val = suma(S.productos, (p) => p.stock * p.costo); const peor = [...ff].sort((a, b) => alcanza(a) - alcanza(b))[0];
  return cabeza('¿Qué te falta?', ff.length ? `Hay <b>${pl(ff.length, 'producto', 'productos')}</b> para pedir. Lo más urgente: ${esc(peor.nombre)}, ${seAcaba(peor).toLowerCase()}. Tenés ${pesos(val)} en mercadería.` : `Nada: está todo cubierto. Tenés ${pesos(val)} en mercadería.`, '<button class="btn" data-a="subir-precios">Subir precios</button><button class="btn gris" data-a="nuevo-producto">Nuevo producto</button>') + `<div class="filtros"><div class="chips" role="group" aria-label="Ver">${[['todos', 'Todo'], ['falta', `Para pedir (${ff.length})`], ...Object.entries(RUBROS)].map(([k, n]) => `<button class="chip" data-a="f-stock" data-id="${k}" aria-pressed="${f.stock === k}">${n}</button>`).join('')}</div><label class="buscar"><input id="busca-stock" type="search" placeholder="Buscar" value="${esc(f.buscaStock)}" autocomplete="off" aria-label="Buscar un producto en el stock"></label></div>
  <div class="tablon"><table><thead><tr><th>Producto</th><th>Quedan</th><th>Alcanza</th><th class="d">Costo</th><th class="d">Precio</th><th class="d">Ganás</th><th><span class="sr">Acciones</span></th></tr></thead><tbody id="filas-stock">${filasStock()}</tbody></table></div>`;
}

/* ---------- Proveedores ---------- */
function vProveedores() {
  const hoyD = new Date(ahora()).getDay(); const pr = S.proveedores.map((x) => { const l = S.productos.filter((p) => p.prov === x.id && (falta(p) || alcanza(p) < 6)).map((p) => [p, pedirDe(p)]); let n = 0; while (n < 7 && !x.pasa.includes((hoyD + n) % 7)) n++; return { ...x, l, n, costo: suma(l, ([p, c]) => p.costo * c) }; }).sort((a, b) => a.n - b.n || b.l.length - a.l.length); const con = pr.filter((x) => x.l.length); const cerca = con[0];
  return cabeza('¿A quién le pedís?', cerca ? `${cerca.n === 0 ? 'Hoy viene' : cerca.n === 1 ? 'Mañana viene' : `El ${DIAS[(hoyD + cerca.n) % 7]} viene`} <b>${esc(cerca.nombre)}</b> y ya te armé el pedido: ${pl(cerca.l.length, 'producto', 'productos')} por ${pesos(cerca.costo)}.` : 'No hace falta pedir nada.') + `<div class="provs">${pr.map((x) => `<section class="bloque prov"><header><div><h2>${esc(x.nombre)}</h2><p>${esc(x.trae)}. ${esc(x.demora)}.</p></div><i class="est ${x.n === 0 ? 'ojo' : ''}">${x.n === 0 ? 'Viene hoy' : x.n === 1 ? 'Viene mañana' : `Viene el ${DIAS[(hoyD + x.n) % 7]}`}</i></header>${x.l.length ? `<ul class="pedido">${x.l.map(([p, c]) => `<li>${foto(p.id)}<span><b>${c}</b> ${esc(p.nombre)}<small>${seAcaba(p)}</small></span><b>${pesos(p.costo * c)}</b></li>`).join('')}</ul><p class="tot"><span>Pedido</span><b>${pesos(x.costo)}</b></p><div class="acc"><button class="btn" data-a="llego" data-id="${x.id}">Llegó el pedido</button><button class="btn gris" data-a="copiar-pedido" data-id="${x.id}">Copiar para WhatsApp</button></div>` : '<p class="vacio">Con lo que hay alcanza. No hace falta pedirle.</p>'}</section>`).join('')}</div>`;
}

/* ---------- Promos ---------- */
function vPromos() {
  const act = S.promos.filter((p) => p.activa);
  return cabeza('¿Qué ofrecés hoy?', `${act.length ? `Tenés <b>${pl(act.length, 'promo', 'promos')}</b> en la góndola.` : 'No hay promos prendidas.'} El descuento se aplica solo cuando el cliente lleva lo que corresponde.`, '<button class="btn" data-a="nueva-promo">Nueva promo</button>') + `<div class="promos">${S.promos.map((p) => { const normal = suma(p.prod, (id) => prod(id).precio) * p.cant; const costo = suma(p.prod, (id) => prod(id).costo) * p.cant; return `<section class="bloque promo${p.activa ? '' : ' off'}"><div class="fotos">${(p.tipo === 'combo' ? p.prod : Array(p.cant).fill(p.prod[0])).slice(0, 3).map((id) => foto(id)).join('')}</div><h2>${esc(nombrePromo(p))}</h2><p class="num">${pesos(p.precio)}</p><p>Sin promo salen ${pesos(normal)}. Te quedan ${pesos(p.precio - costo)} y ya salió ${pl(p.usos, 'vez', 'veces')}.</p><button class="llave" data-a="promo" data-id="${p.id}" role="switch" aria-checked="${p.activa}"><i></i>${p.activa ? 'Prendida' : 'Apagada'}</button></section>`; }).join('')}</div>`;
}

/* ---------- Reportes ---------- */
function vReportes() {
  const l = validas().filter((v) => v.t > ahora() - 30 * 864e5); const t = total(l); const g = ganancia(l); const dias = [...Array(30)].map((_, i) => { const d = new Date(ahora()); d.setDate(d.getDate() - 29 + i); const x = l.filter((v) => mismoDia(v.t, d)); return { d, t: total(x), g: ganancia(x) }; }); const M = Math.max(...dias.map((x) => x.t));
  const cal = [1, 2, 3, 4, 5, 6, 0].map((d) => HORAS.map((h) => total(l.filter((v) => { const x = new Date(v.t); return x.getDay() === d && x.getHours() === h; })))); const mc = Math.max(...cal.flat()); let mejor = [0, 0]; cal.forEach((r, i) => r.forEach((x, j) => { if (x === mc) mejor = [i, j]; }));
  const porP = {}; const porR = {}; l.forEach((v) => v.items.forEach((i) => { if (!i.id) return; porP[i.id] = (porP[i.id] || 0) + (i.precio - i.costo) * i.cant; const r = prod(i.id).rubro; porR[r] = (porR[r] || 0) + i.precio * i.cant; })); const top = Object.entries(porP).sort((a, b) => b[1] - a[1]).slice(0, 6); const rs = Object.entries(porR).sort((a, b) => b[1] - a[1]); const med = Object.keys(MEDIOS).map((k) => [k, total(l.filter((v) => v.medio === k))]);
  return cabeza('¿Cuánto te queda?', `En 30 días vendiste <b>${pesos(t)}</b> y te quedaron <b>${pesos(g)}</b>. Tu mejor momento es el ${DIAS[(mejor[0] + 1) % 7]} a las ${HORAS[mejor[1]]}.`, '<button class="btn gris" data-a="csv-mes">Bajar a Excel</button>') + `<div class="reportes">
  <section class="bloque ancho"><h2>Día por día</h2><div class="treinta">${dias.map((x) => `<div title="${DIAS[x.d.getDay()]} ${fecha(x.d)}: vendiste ${pesos(x.t)}, te quedaron ${pesos(x.g)}"><i style="height:${((x.t - x.g) / M) * 100}%"></i><u style="height:${(x.g / M) * 100}%"></u><span>${x.d.getDay() === 1 ? fecha(x.d) : ''}</span></div>`).join('')}</div><p class="ley"><u></u>Lo que te quedó <i></i>Lo que costó</p></section>
  <section class="bloque ancho"><h2>¿Cuándo se te llena?</h2><div class="calor" role="img" aria-label="Ventas por día y hora. El pico es el ${DIAS[(mejor[0] + 1) % 7]} a las ${HORAS[mejor[1]]}."><span></span>${HORAS.map((h) => `<span class="h">${h}</span>`).join('')}${cal.map((r, i) => `<span class="dd">${DIAS[(i + 1) % 7].slice(0, 3)}</span>${r.map((x) => `<i style="--k:${(x / mc).toFixed(2)}"></i>`).join('')}`).join('')}</div></section>
  <section class="bloque"><h2>Lo que más te deja</h2><ul class="deja">${top.map(([id, x]) => `<li>${foto(id)}<span>${esc(prod(id).nombre)}<i><u style="width:${(x / top[0][1]) * 100}%"></u></i></span><b>${pesos(x)}</b></li>`).join('')}</ul></section>
  <section class="bloque"><h2>Qué se llevan</h2><ul class="deja sinfoto">${rs.map(([r, x]) => `<li><span>${RUBROS[r]}<i><u style="width:${(x / rs[0][1]) * 100}%"></u></i></span><b>${Math.round((x / t) * 100)}%</b></li>`).join('')}</ul><h2>Cómo te pagan</h2><div class="medb">${med.map(([k, x]) => `<div class="m-${k}" style="flex:${x}"></div>`).join('')}</div><ul class="medl">${med.map(([k, x]) => `<li><i class="m-${k}"></i>${MEDIOS[k]} ${Math.round((x / t) * 100)}%</li>`).join('')}</ul></section></div>`;
}

/* ---------- Empleados ---------- */
function vEmpleados() {
  const d = new Date(ahora()).getDay(); const l = validas().filter((v) => v.t > ahora() - 30 * 864e5); const hoyT = S.empleados.filter((e) => e.turnos[d]);
  return cabeza('¿Quién atiende?', `Hoy ${hoyT.length > 1 ? 'están' : 'está'} <b>${hoyT.map((e) => `${esc(e.nombre)} de ${e.turnos[d]}`).join(' y ') || 'el dueño'}</b>. Cada uno entra con su usuario y ve lo que vos le dejes ver.`, '<button class="btn" data-a="nuevo-empleado">Nuevo empleado</button>') + `<div class="empleados">${S.empleados.map((e) => { const v = l.filter((x) => x.quien === e.id); return `<section class="bloque emp"><header><span class="cara">${esc(e.nombre[0])}</span><div><h2>${esc(e.nombre)}</h2><p>${esc(e.puesto)}</p></div></header><ol class="semana">${[1, 2, 3, 4, 5, 6, 0].map((x) => `<li class="${e.turnos[x] ? 'si' : ''}${x === d ? ' hoy' : ''}"><b>${DIAS[x][0].toUpperCase()}</b><span>${e.turnos[x]?.replace(' a ', '–') || ''}</span></li>`).join('')}</ol><p class="vend"><b>${pesos(total(v))}</b> vendidos en 30 días, en ${pl(v.length, 'venta', 'ventas')}.</p><div class="permisos">${[['fiar', 'Puede fiar'], ['anular', 'Puede anular ventas'], ['costos', 'Ve los costos']].map(([k, n]) => `<button class="llave" data-a="permiso" data-id="${e.id}" data-k="${k}" role="switch" aria-checked="${e.puede[k]}"><i></i>${n}</button>`).join('')}</div></section>`; }).join('')}</div>`;
}

/* ---------- Ventanas ---------- */
const hoja = $('#hoja');
function abrir(html, clase = '') { hoja.className = `hoja ${clase}`; hoja.innerHTML = html; if (!hoja.open) hoja.showModal(); }
const forma = (titulo, bajada, campos, boton, que, id = '') => abrir(`<form method="dialog" data-que="${que}" data-id="${id}"><h2>${titulo}</h2>${bajada ? `<p class="gde">${bajada}</p>` : ''}${campos}<div class="acc"><button class="btn" value="ok">${boton}</button><button class="btn gris" type="button" data-a="cerrar-hoja">Cancelar</button></div></form>`);
const campo = (n, k, extra = '', valor = '') => `<label class="campo"><span>${n}</span><input name="${k}" value="${esc(valor)}" ${extra}></label>`;
const plata = 'type="number" inputmode="numeric" min="1" step="1" required';
const elige = (n, k, o) => `<label class="campo"><span>${n}</span><select name="${k}">${o.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`;
const VENTANAS = {
  libre: () => forma('Monto libre', 'Para lo que no está cargado: una fotocopia, un caramelo suelto.', campo('¿Qué es?', 'que', 'required maxlength="30" placeholder="Fotocopias"') + campo('¿Cuánto?', 'monto', plata), 'Sumar al ticket', 'libre'),
  'nuevo-cliente': () => forma('Nuevo cliente', '', campo('Nombre', 'nombre', 'required maxlength="30"') + campo('Nota', 'nota', 'maxlength="60" placeholder="Paga los viernes"'), 'Agregar', 'cliente'),
  'cobrar-fiado': (id) => { const c = S.clientes.find((x) => x.id === id); forma(`${esc(c.nombre)} te paga`, `Te debe ${pesos(deuda(c))}. Puede ser todo o una parte.`, campo('¿Cuánto?', 'monto', `${plata} max="${deuda(c)}"`, deuda(c)) + elige('¿Con qué?', 'medio', [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia']]), 'Registrar el pago', 'pago', id); },
  anotar: (id) => { const c = S.clientes.find((x) => x.id === id); forma(`Anotarle a ${esc(c.nombre)}`, '', campo('¿Qué llevó?', 'que', 'required maxlength="40"') + campo('¿Cuánto?', 'monto', plata), 'Anotar', 'anotar', id); },
  gasto: () => forma('Anotar un gasto', 'Sale del efectivo de la caja.', campo('¿En qué?', 'que', 'required maxlength="40" placeholder="Hielo"') + campo('¿Cuánto?', 'monto', plata), 'Anotar', 'gasto'),
  'abrir-caja': () => forma('Abrir la caja', '¿Con cuánto efectivo arrancás?', campo('Efectivo', 'monto', plata, 30000), 'Abrir', 'abrir-caja'),
  'cerrar-caja': () => forma('Contá los billetes', 'El sistema no te dice cuánto tendría que haber hasta que terminás. Así la cuenta es de verdad.', `<div class="billetes">${[20000, 10000, 2000, 1000, 500, 200, 100].map((b) => `<label><span>${pesos(b)}</span><input type="number" inputmode="numeric" min="0" step="1" name="b${b}" value="0" aria-label="Cantidad de billetes de ${b}"></label>`).join('')}</div><p class="tot"><span>Contaste</span><b id="contado">$0</b></p>`, 'Cerrar la caja', 'cerrar-caja'),
  ajustar: (id) => { const p = prod(id); forma(esc(p.nombre), `Hoy hay ${p.stock}. Si se rompió uno o llegó más, corregilo acá.`, campo('¿Cuántos hay?', 'stock', 'type="number" inputmode="numeric" min="0" step="1" required', p.stock) + campo('Avisarme cuando queden', 'min', 'type="number" inputmode="numeric" min="0" step="1" required', p.min) + campo('Precio', 'precio', plata, p.precio) + campo('Costo', 'costo', plata, p.costo), 'Guardar', 'ajustar', id); },
  'nuevo-producto': () => forma('Nuevo producto', 'Podés pasar el lector en el casillero del código.', campo('Nombre', 'nombre', 'required maxlength="40"') + campo('Código de barras', 'codigo', 'inputmode="numeric" maxlength="14"') + elige('Rubro', 'rubro', Object.entries(RUBROS)) + elige('Proveedor', 'prov', S.proveedores.map((x) => [x.id, x.nombre])) + campo('Costo', 'costo', plata) + campo('Precio', 'precio', plata) + campo('¿Cuántos hay?', 'stock', 'type="number" inputmode="numeric" min="0" step="1" required') + campo('Avisarme cuando queden', 'min', 'type="number" inputmode="numeric" min="0" step="1" required', 6), 'Agregar', 'producto'),
  'nueva-promo': () => forma('Nueva promo', 'Se aplica sola en el ticket.', elige('Producto', 'prod', S.productos.map((p) => [p.id, `${p.nombre}, ${pesos(p.precio)}`])) + campo('Llevando', 'cant', 'type="number" inputmode="numeric" min="2" max="12" step="1" required', 2) + campo('Pagan en total', 'precio', plata), 'Prender la promo', 'promo'),
  'nuevo-empleado': () => forma('Nuevo empleado', 'Entra con su usuario y vende. Los costos, la ganancia y los reportes no los ve.', campo('Nombre', 'nombre', 'required maxlength="20"') + campo('Turno', 'puesto', 'required maxlength="30" placeholder="Turno tarde"'), 'Agregar', 'empleado'),
  'subir-precios': () => { forma('Subir precios', 'Elegí qué sube y cuánto. Antes de tocar nada te muestro cómo queda.', elige('¿Qué sube?', 'que', [['todo', 'Todo el kiosco'], ...Object.entries(RUBROS).map(([k, n]) => [`r:${k}`, n]), ...S.proveedores.map((x) => [`p:${x.id}`, `Lo de ${x.nombre}`])]) + campo('¿Cuánto por ciento?', 'pct', 'type="number" inputmode="decimal" min="-50" max="200" step="1" required', 10) + elige('Redondear a', 'red', [[100, '$100'], [50, '$50'], [10, '$10']]) + '<ul class="lista vista" id="previa"></ul>', 'Subir los precios', 'subir'); previa(); },
};
const alcance = (q) => S.productos.filter((p) => q === 'todo' || (q[0] === 'r' ? p.rubro === q.slice(2) : p.prov === q.slice(2)));
const subido = (p, pct, red) => Math.max(red, Math.round((p.precio * (1 + pct / 100)) / red) * red);
function previa() { const x = $('form[data-que=subir]'); if (!x) return; const d = Object.fromEntries(new FormData(x)); const l = alcance(d.que); const hasta = l.length > 5 ? 4 : 5; $('#previa').innerHTML = l.slice(0, hasta).map((p) => `<li>${foto(p.id)}<span>${esc(p.nombre)}</span><s>${pesos(p.precio)}</s><b>${pesos(subido(p, Number(d.pct), Number(d.red)))}</b></li>`).join('') + (l.length > hasta ? `<li><span>y ${l.length - hasta} más</span></li>` : ''); }

const GUARDA = {
  libre: (d) => { libres.push({ que: d.que, monto: Number(d.monto) }); },
  cliente: (d) => { const id = `c${Date.now()}`; S.clientes.push({ id, nombre: d.nombre, nota: d.nota, vence: ahora() + 7 * 864e5, movs: [] }); f.cliente = id; avisar(`Ya podés fiarle a ${d.nombre}.`); },
  pago: (d, id) => { const c = S.clientes.find((x) => x.id === id); c.movs.push({ t: ahora(), que: `Pagó con ${MEDIOS[d.medio].toLowerCase()}`, monto: -Number(d.monto), medio: d.medio }); avisar(deuda(c) > 0 ? `Listo. A ${c.nombre} le quedan ${pesos(deuda(c))}.` : `Listo. ${c.nombre} quedó al día.`); },
  anotar: (d, id) => { const c = S.clientes.find((x) => x.id === id); c.movs.push({ t: ahora(), que: d.que, monto: Number(d.monto) }); avisar(`Anotado. ${c.nombre} debe ${pesos(deuda(c))}.`); },
  gasto: (d) => { S.gastos.push({ t: ahora(), que: d.que, monto: Number(d.monto) }); avisar(`Anotado: ${pesos(Number(d.monto))} en ${d.que.toLowerCase()}.`); },
  'abrir-caja': (d) => { S.caja = { abierta: true, desde: ahora(), quien: quienEsta(), inicial: Number(d.monto) }; avisar('Caja abierta.'); },
  'cerrar-caja': (d) => {
    const contado = suma([20000, 10000, 2000, 1000, 500, 200, 100], (b) => b * Number(d[`b${b}`] || 0)); const dif = contado - efectivoEsperado().total; const quien = rol === 'dueno' ? 'vos' : quienEsta();
    S.cierres.unshift({ t: ahora(), quien, dif }); S.caja = { ...S.caja, abierta: false }; guardar();
    setTimeout(() => abrir(rol === 'dueno' ? `<h2>${dif === 0 ? 'Está justo' : dif < 0 ? `Faltan ${pesos(-dif)}` : `Sobran ${pesos(dif)}`}</h2><p class="gde">Contaste ${pesos(contado)} y tenía que haber ${pesos(contado - dif)}. Queda guardado con la hora y quién cerró.</p><div class="acc"><button class="btn" data-a="cerrar-hoja" autofocus>Entendido</button></div>` : `<h2>Caja cerrada</h2><p class="gde">Contaste ${pesos(contado)}. Si hay una diferencia, la ve el dueño.</p><div class="acc"><button class="btn" data-a="cerrar-hoja" autofocus>Listo</button></div>`), 0);
  },
  ajustar: (d, id) => { const p = prod(id); const antes = p.stock; Object.assign(p, { stock: Number(d.stock), min: Number(d.min), precio: Number(d.precio), costo: Number(d.costo) }); S.movStock.push({ t: ahora(), id, cant: p.stock - antes, por: 'Ajuste' }); avisar(`${p.nombre}: guardado.`); },
  producto: (d) => { S.productos.push({ id: `n${Date.now()}`, nombre: d.nombre, codigo: d.codigo || String(Date.now()).slice(0, 13), rubro: d.rubro, prov: d.prov, costo: Number(d.costo), precio: Number(d.precio), stock: Number(d.stock), min: Number(d.min), sale: 0, propio: true }); avisar(`${d.nombre} ya está en la góndola.`); },
  promo: (d) => { S.promos.unshift({ id: `p${Date.now()}`, activa: true, tipo: 'cantidad', prod: [d.prod], cant: Number(d.cant), precio: Number(d.precio), usos: 0 }); avisar('La promo ya está prendida.'); },
  empleado: (d) => { S.empleados.push({ id: `e${Date.now()}`, nombre: d.nombre, puesto: d.puesto, turnos: {}, puede: { fiar: false, anular: false, costos: false } }); avisar(`${d.nombre} ya puede entrar.`); },
  subir: (d) => { const l = alcance(d.que); l.forEach((p) => { p.precio = subido(p, Number(d.pct), Number(d.red)); }); avisar(`Cambiaron ${pl(l.length, 'precio', 'precios')}. La góndola ya los muestra.`); },
};

/* ---------- Acciones ---------- */
const A = {
  sumar: (b) => sumar(b.dataset.id, b.classList.contains('prod') ? b : null), restar: (b) => restar(b.dataset.id), 'sacar-libre': (b) => { libres.splice(Number(b.dataset.id), 1); pintarTicket(); },
  medio: (b) => { medio = b.dataset.id; if (medio === 'fiado' && rol === 'empleado' && !S.empleados.find((e) => e.id === quienEsta())?.puede.fiar) { medio = 'efectivo'; avisar(`${persona(quienEsta())} no tiene permiso para fiar.`); } pintarTicket(); }, paga: (b) => { paga = Number(b.dataset.id); pintarTicket(); }, cobrar, lector,
  rubro: (b) => { rubro = b.dataset.id; pintar(true); }, 'abrir-ticket': () => { const t = $('#ticket'); t.classList.toggle('abierto'); pintarTicket(); document.body.classList.toggle('con-ticket', t.classList.contains('abierto')); },
  cliente: (b) => { f.cliente = b.dataset.id; pintar(true); if (innerWidth < 900) $('.hojita')?.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' }); }, dias: (b) => { f.dias = b.dataset.id; f.cuantas = 30; pintar(true); }, 'mas-ventas': () => { f.cuantas += 40; pintar(true); }, 'ver-venta': (b) => verVenta(b.dataset.id),
  anular: (b) => { const n = Number(b.dataset.id); const v = ventas().find((x) => x.n === n); S.anuladas.push(n); v.items.forEach((i) => { const p = i.id && prod(i.id); if (p) p.stock += i.cant; }); if (v.cliente) S.clientes.find((c) => c.id === v.cliente)?.movs.push({ t: ahora(), que: 'Venta anulada', monto: -v.total }); medirRitmo(); guardar(); hoja.close(); avisar(`Venta ${n} anulada. La mercadería volvió al stock.`); pintar(true); },
  'f-stock': (b) => { f.stock = b.dataset.id; if (location.hash === '#stock/falta') history.replaceState(null, '', '#stock'); pintar(true); }, promo: (b) => { const p = S.promos.find((x) => x.id === b.dataset.id); p.activa = !p.activa; guardar(); pintar(true); }, permiso: (b) => { const e = S.empleados.find((x) => x.id === b.dataset.id); e.puede[b.dataset.k] = !e.puede[b.dataset.k]; guardar(); pintar(true); },
  llego: (b) => { const l = S.productos.filter((p) => p.prov === b.dataset.id && (falta(p) || alcanza(p) < 6)).map((p) => [p, pedirDe(p)]); const c = suma(l, ([p, n]) => p.costo * n); l.forEach(([p, n]) => { p.stock += n; S.movStock.push({ t: ahora(), id: p.id, cant: n, por: 'Pedido' }); }); guardar(); avisar(`Entraron ${pl(l.length, 'producto', 'productos')} al stock, por ${pesos(c)}.`); pintar(true); },
  'copiar-pedido': async (b) => { const x = S.proveedores.find((p) => p.id === b.dataset.id); const t = `Hola ${x.contacto}, soy de ${nombre()}. Te paso el pedido:\n${S.productos.filter((p) => p.prov === x.id && (falta(p) || alcanza(p) < 6)).map((p) => `${pedirDe(p)} ${p.nombre}`).join('\n')}`; try { await navigator.clipboard.writeText(t); avisar('Copiado. Pegalo en el chat del proveedor.'); } catch { abrir(`<h2>El pedido</h2><p class="gde pre">${esc(t)}</p><div class="acc"><button class="btn" data-a="cerrar-hoja">Cerrar</button></div>`); } },
  csv: () => bajar(ventas().filter((v) => enRango(v, f.dias) && (f.quien === 'todos' || v.quien === f.quien) && (f.medio === 'todos' || v.medio === f.medio))), 'csv-mes': () => bajar(validas().filter((v) => v.t > ahora() - 30 * 864e5)),
  'cerrar-hoja': () => hoja.close(), rol: (b) => { rol = b.dataset.id; vaciar(); if (rol === 'empleado' && !['vender', 'fiado', 'caja'].includes(vista())) location.hash = 'vender'; pintar(); avisar(rol === 'empleado' ? `Así lo ve ${persona(quienEsta())}: vende, fía y cierra la caja. Nada más.` : 'Así lo ves vos: todo.'); }, mas: () => abrir(`<h2>Todo el sistema</h2><nav class="todas">${visibles().map(([k, n]) => `<a href="#${k}" data-a="cerrar-hoja">${IC[k]}${n}</a>`).join('')}</nav><div class="rol ancha"><span>Entraste como</span><div>${botonesRol()}</div></div><button class="btn gris" data-a="reiniciar">Volver a empezar la demo</button>`),
  reiniciar: () => { try { localStorage.removeItem(LLAVE); } catch { /* nada que borrar */ } S = nuevo(ahora()); H = historial(ahora()); vaciar(); medirRitmo(); hoja.close(); pintar(); avisar('Volvió todo a como estaba.'); },
};
function bajar(l) { const c = (x) => `"${String(x).replace(/"/g, '""')}"`; const t = [['Fecha', 'Hora', 'Vendió', 'Productos', 'Pagó con', 'Total', 'Ganancia'], ...l.map((v) => [new Date(v.t).toLocaleDateString('es-AR'), hora(v.t), persona(v.quien), resumen(v), v.anulada ? 'Anulada' : MEDIOS[v.medio], v.total, ganancia([v])])].map((r) => r.map(c).join(';')).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`\ufeff${t}`], { type: 'text/csv;charset=utf-8' })); a.download = 'ventas-de-ejemplo.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

let reloj; function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(reloj); reloj = setTimeout(() => a.classList.remove('ve'), 3600); }
const botonesRol = () => [['dueno', 'Dueño'], ['empleado', 'Empleado']].map(([k, n]) => `<button data-a="rol" data-id="${k}" aria-pressed="${rol === k}">${n}</button>`).join('');
const VISTAS = { vender: vVender, fiado: vFiado, caja: vCaja, hoy: vHoy, ventas: vVentas, stock: vStock, proveedores: vProveedores, promos: vPromos, reportes: vReportes, empleados: vEmpleados };

function pintar(quieto) {
  const v = vista(); const y = scrollY; const pend = S.productos.filter(falta).length;
  $('#nav').innerHTML = visibles().map(([k, n]) => `<a href="#${k}" ${v === k ? 'aria-current="page"' : ''}>${IC[k]}<span>${n}</span>${k === 'stock' && pend ? `<b>${pend}</b>` : ''}</a>`).join('');
  $('#tabs').innerHTML = (rol === 'dueno' ? ['vender', 'hoy', 'fiado', 'stock'] : ['vender', 'fiado', 'caja']).map((k) => `<a href="#${k}" ${v === k ? 'aria-current="page"' : ''}>${IC[k]}<span>${SECCIONES.find((s) => s[0] === k)[1]}</span></a>`).join('') + `<button data-a="mas">${IC.mas}<span>Más</span></button>`;
  $('#rol').innerHTML = botonesRol(); document.body.dataset.vista = v; document.body.classList.remove('con-ticket');
  $('#vista').innerHTML = VISTAS[v](); if (v === 'vender') pintarTicket();
  if (quieto) scrollTo(0, y); 
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]'); if (!b) { if (e.target === hoja) hoja.close(); return; }
  const a = b.dataset.a; if (VENTANAS[a]) VENTANAS[a](b.dataset.id); else A[a]?.(b);
});
document.addEventListener('submit', (e) => { const x = e.target; if (!x.dataset.que) return; const d = Object.fromEntries(new FormData(x)); GUARDA[x.dataset.que](d, x.dataset.id); medirRitmo(); guardar(); pintar(true); });
document.addEventListener('input', (e) => {
  if (e.target.id === 'buscar') { busca = e.target.value; marcarGondola(); }
  if (e.target.id === 'busca-stock') { f.buscaStock = e.target.value; $('#filas-stock').innerHTML = filasStock(); }
  if (e.target.closest('form[data-que=subir]')) previa();
  if (e.target.closest('.billetes')) $('#contado').textContent = pesos(suma([...document.querySelectorAll('.billetes input')], (i) => Number(i.name.slice(1)) * Number(i.value || 0)));
});
document.addEventListener('change', (e) => { if (e.target.dataset.f) { f[e.target.dataset.f] = e.target.value; f.cuantas = 30; pintar(true); } if (e.target.id === 'a-quien') { aQuien = e.target.value; } });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.id !== 'buscar') return; e.preventDefault(); const q = e.target.value.trim(); const l = filtrados(); const p = S.productos.find((x) => x.codigo === q) || (l.length === 1 && q ? l[0] : null);
  if (p) { if (p.codigo === q) bip(); busca = ''; e.target.value = ''; sumar(p.id); }
});
addEventListener('hashchange', () => { pintar(); scrollTo(0, 0); if (document.hasFocus()) $('#vista').focus({ preventScroll: true }); });

medirRitmo();
if (par.has('solo')) { document.body.classList.add('solo'); const n = par.get('n'); if (n) document.querySelectorAll('[data-nombre]').forEach((x) => { x.textContent = n; }); }
iniciar({ rubro: 'kioscos', generico: 'La Eskina', pista: 'El nombre de tu kiosco', frase: 'Probá el sistema de La Eskina.', bajada: 'Todo lo que ves es de ejemplo.', boton: 'Quiero uno así', invita: 'Probalo con tu nombre', cosa: 'el sistema para', titulo: document.title });
pintar();
