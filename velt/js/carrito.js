import { $id, $qs, $qsa, crear } from './utils/dom.js';
import { guardar, leer } from './utils/storage.js';
import { formatearPrecio, linkWhatsapp } from './utils/format.js';
import { obtenerProductos, CATEGORIAS, icono } from './catalogo.js';

const CLAVE = 'carrito';
let idsCarrito = new Set(leer(CLAVE, []));

function persistir() {
  guardar(CLAVE, Array.from(idsCarrito));
}

export function estaEnCarrito(id) {
  return idsCarrito.has(id);
}

export function contarItems() {
  return idsCarrito.size;
}

// ─── Actualiza todos los botones "Agregar" visibles en la página actual ───
function sincronizarBotones() {
  $qsa('[data-agregar]').forEach((btn) => {
    const id = btn.dataset.agregar;
    const enCarrito = estaEnCarrito(id);
    btn.classList.toggle('en-carrito', enCarrito);
    btn.innerHTML = enCarrito
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M4 12.5 9.5 18 20 6"/></svg> Agregado'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg> Agregar';
  });
}

function actualizarBadge() {
  $qsa('[data-carrito-badge]').forEach((b) => {
    const n = contarItems();
    b.textContent = n;
    b.style.display = n > 0 ? 'flex' : 'none';
  });
}

async function toggleProducto(id) {
  if (idsCarrito.has(id)) idsCarrito.delete(id);
  else idsCarrito.add(id);
  persistir();
  sincronizarBotones();
  actualizarBadge();
  await renderDrawer();
}

// ─── Cálculo de totales, separando pagos únicos de recurrencias mensuales ───
async function calcularTotales() {
  const productos = await obtenerProductos();
  const items = productos.filter((p) => idsCarrito.has(p.id));
  let totalUnico = 0;
  let totalMensual = 0;
  items.forEach((p) => {
    if (p.recurrencia === 'mensual') totalMensual += Number(p.precioDesde);
    else totalUnico += Number(p.precioDesde);
  });
  return { items, totalUnico, totalMensual };
}

// ─── Render del contenido del drawer ───
async function renderDrawer() {
  const lista = $id('carritoLista');
  const vacio = $id('carritoVacio');
  const footer = $id('carritoFooter');
  if (!lista) return;

  const { items, totalUnico, totalMensual } = await calcularTotales();

  lista.innerHTML = '';
  if (!items.length) {
    if (vacio) vacio.style.display = 'block';
    if (footer) footer.style.display = 'none';
    return;
  }
  if (vacio) vacio.style.display = 'none';
  if (footer) footer.style.display = 'block';

  items.forEach((p) => {
    const cat = CATEGORIAS[p.categoria];
    const fila = crear('div', { clase: `carrito-item accent-${cat.accent}` });
    fila.innerHTML = `
      <div class="icon">${icono(p.icono)}</div>
      <div class="carrito-item-info">
        <strong>${p.nombre}</strong>
        <span class="mono">${cat.nombre} · ${formatearPrecio(p.precioDesde)}${p.recurrencia === 'mensual' ? '/mes' : ''}</span>
      </div>
      <button type="button" class="carrito-quitar" data-quitar="${p.id}" aria-label="Quitar ${p.nombre}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    `;
    lista.appendChild(fila);
  });

  const totalUnicoEl = $id('carritoTotalUnico');
  const totalMensualEl = $id('carritoTotalMensual');
  const filaMensual = $id('carritoFilaMensual');
  if (totalUnicoEl) totalUnicoEl.textContent = formatearPrecio(totalUnico);
  if (filaMensual) filaMensual.style.display = totalMensual > 0 ? 'flex' : 'none';
  if (totalMensualEl) totalMensualEl.textContent = formatearPrecio(totalMensual) + '/mes';
}

// ─── Abrir / cerrar drawer ───
function abrirCarrito() {
  $id('carritoDrawer')?.classList.add('abierto');
  $id('carritoOverlay')?.classList.add('visible');
  document.body.style.overflow = 'hidden';
}
function cerrarCarrito() {
  $id('carritoDrawer')?.classList.remove('abierto');
  $id('carritoOverlay')?.classList.remove('visible');
  document.body.style.overflow = '';
}

// ─── Armado del mensaje de WhatsApp ───
async function construirMensajeWhatsapp() {
  const { items, totalUnico, totalMensual } = await calcularTotales();
  if (!items.length) return 'Hola VELT! Quiero hacer una consulta sobre sus servicios.';

  const lineas = items.map((p) => {
    const cat = CATEGORIAS[p.categoria];
    const precio = p.recurrencia === 'mensual' ? `${formatearPrecio(p.precioDesde)}/mes` : formatearPrecio(p.precioDesde);
    return `• ${p.nombre} (${cat.nombre}) — ${precio}`;
  }).join('\n');

  let totales = '';
  if (totalUnico > 0) totales += `\nTotal pago único: ${formatearPrecio(totalUnico)}`;
  if (totalMensual > 0) totales += `\nTotal mensual estimado: ${formatearPrecio(totalMensual)}/mes`;

  return `Hola VELT! Quiero pedir presupuesto por lo siguiente:\n\n${lineas}\n${totales}\n\n¿Podemos coordinar los detalles?`;
}

export function actualizarUI() {
  sincronizarBotones();
  actualizarBadge();
}

// ─── Inicialización: eventos delegados + primer render ───
export function iniciarCarrito() {
  actualizarUI();
  renderDrawer();

  document.addEventListener('click', async (e) => {
    const btnAgregar = e.target.closest('[data-agregar]');
    if (btnAgregar) {
      toggleProducto(btnAgregar.dataset.agregar);
      return;
    }
    const btnQuitar = e.target.closest('[data-quitar]');
    if (btnQuitar) {
      toggleProducto(btnQuitar.dataset.quitar);
      return;
    }
    if (e.target.closest('[data-abrir-carrito]')) { abrirCarrito(); return; }
    if (e.target.closest('[data-cerrar-carrito]')) { cerrarCarrito(); return; }
    if (e.target.id === 'carritoOverlay') { cerrarCarrito(); return; }
    if (e.target.closest('#carritoVaciar')) {
      idsCarrito.clear();
      persistir();
      sincronizarBotones();
      actualizarBadge();
      await renderDrawer();
      return;
    }
    if (e.target.closest('#carritoWhatsapp')) {
      const mensaje = await construirMensajeWhatsapp();
      window.open(linkWhatsapp(mensaje), '_blank', 'noopener');
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarCarrito();
  });
}
