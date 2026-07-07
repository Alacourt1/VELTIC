import { db, collection, getDocs, firebaseListo } from './firebase.js';
import { $id, crear } from './utils/dom.js';
import { formatearPrecio, linkWhatsapp, mensajeConsultaServicio } from './utils/format.js';

// ───────────────────────────────────────────────────────────────
// Categorías: metadata fija (define la estructura del sitio).
// ───────────────────────────────────────────────────────────────
export const CATEGORIAS = {
  webs:      { nombre: 'Webs',      accent: 'violet', pagina: 'webs.html',      eyebrow: 'sitios y páginas',        tag: 'Elegí el plan ideal para tu presencia online.' },
  marketing: { nombre: 'Marketing', accent: 'amber',  pagina: 'marketing.html', eyebrow: 'visibilidad y crecimiento', tag: 'Elegí el plan ideal para tu crecimiento.' },
  crm:       { nombre: 'CRM',       accent: 'pink',   pagina: 'crm.html',       eyebrow: 'gestión comercial',       tag: 'Tu cartera de clientes, ordenada y en un solo lugar.' },
  apps:      { nombre: 'Apps',      accent: 'cyan',   pagina: 'apps.html',      eyebrow: 'móvil y web',             tag: 'Aplicaciones instalables a medida de tu operación.' },
  sistemas:  { nombre: 'Sistemas',  accent: 'full',   pagina: 'sistemas.html',  eyebrow: 'a medida',                tag: 'Software interno adaptado 100% a tus procesos.' },
};

// ───────────────────────────────────────────────────────────────
// Catálogo de respaldo (fallback). El panel admin edita estos mismos
// campos en Firestore, colección "productos", un documento por id.
// Marketing usa los precios y características reales del flyer de VELT.
// ───────────────────────────────────────────────────────────────
export const PRODUCTOS_FALLBACK = [
  // ── WEBS: 3 planes ──
  {
    id: 'webs-basico', categoria: 'webs', orden: 1, icono: 'basico',
    nombre: 'Landing Básica', recurrencia: 'unico', precioDesde: 70000,
    tagline: 'Ideal para validar tu idea y empezar a recibir clientes.',
    features: [
      '1 página de alto impacto',
      'Botón de WhatsApp y formulario de contacto',
      'Diseño adaptado a celulares',
      'Hosting y dominio el primer año',
      'Entrega en 5 a 7 días',
    ],
    destacado: false, activo: true, pagina: 'landing-page.html',
  },
  {
    id: 'webs-estandar', categoria: 'webs', orden: 2, icono: 'estandar',
    nombre: 'Web Profesional', recurrencia: 'unico', precioDesde: 130000,
    tagline: 'Para negocios que quieren una presencia seria y completa.',
    features: [
      'Hasta 5 secciones o páginas',
      'Diseño 100% a tu marca',
      'SEO inicial para aparecer en Google',
      'Google Maps, redes y WhatsApp integrados',
      'Certificado SSL y hosting configurado',
    ],
    destacado: true, activo: true,
  },
  {
    id: 'webs-premium', categoria: 'webs', orden: 3, icono: 'premium',
    nombre: 'Tienda Online', recurrencia: 'unico', precioDesde: 280000,
    tagline: 'Vendé online con catálogo, carrito y cobros integrados.',
    features: [
      'Catálogo de productos ilimitado',
      'Carrito de compras y pagos online',
      'Panel para cargar productos vos mismo',
      'Capacitación incluida',
      'Soporte post-entrega',
    ],
    destacado: false, activo: true,
  },

  // ── MARKETING: 3 planes (precios y features del flyer de VELT) ──
  {
    id: 'marketing-basico', categoria: 'marketing', orden: 1, icono: 'basico',
    nombre: 'Plan Básico', recurrencia: 'mensual', precioDesde: 45000,
    tagline: 'Ideal para emprendedores que están empezando.',
    features: [
      '10 publicaciones al mes',
      '1 reel al mes',
      'Estrategia personalizada',
      'Reporte mensual de resultados',
    ],
    destacado: false, activo: true,
  },
  {
    id: 'marketing-estandar', categoria: 'marketing', orden: 2, icono: 'estandar',
    nombre: 'Plan Estándar', recurrencia: 'mensual', precioDesde: 75000,
    tagline: 'Para marcas que quieren crecer y posicionarse.',
    features: [
      '15 publicaciones al mes',
      '3 reels al mes',
      'Apoyo de infraestructura de marketing',
      'Rediseño de la página',
      'Reporte mensual de resultados',
    ],
    destacado: true, activo: true,
  },
  {
    id: 'marketing-premium', categoria: 'marketing', orden: 3, icono: 'premium',
    nombre: 'Plan Premium', recurrencia: 'mensual', precioDesde: 100000,
    tagline: 'Solución completa para marcas que quieren liderar su mercado.',
    features: [
      '25 publicaciones al mes',
      '5 reels al mes',
      'Rediseño de la página',
      'Web simple para promocionar tu marca',
      'Reporte y optimización continua',
    ],
    destacado: false, activo: true,
  },

  // ── CRM / APPS / SISTEMAS: un producto por categoría ──
  {
    id: 'crm-medida', categoria: 'crm', orden: 1, icono: 'usuarios',
    nombre: 'CRM a Medida', recurrencia: 'unico', precioDesde: 350000,
    tagline: 'Gestioná clientes, ventas y seguimiento en un solo lugar.',
    features: [
      'Base de clientes centralizada',
      'Embudo de ventas por etapas',
      'Historial de cada cliente',
      'Reportes y estadísticas',
      'Capacitación para tu equipo',
    ],
    destacado: false, activo: true, pagina: 'crm.html',
  },
  {
    id: 'apps-medida', categoria: 'apps', orden: 1, icono: 'movil',
    nombre: 'Apps Móviles y Web', recurrencia: 'unico', precioDesde: 480000,
    tagline: 'Instalables como PWA o publicadas en las tiendas.',
    features: [
      'App instalable sin pasar por tiendas (PWA)',
      'Notificaciones y modo offline básico',
      'Panel de administración incluido',
      'Login de usuarios (Google y/o email)',
      'Demo funcional temprana',
    ],
    destacado: false, activo: true, pagina: 'apps.html',
  },
  {
    id: 'sistemas-medida', categoria: 'sistemas', orden: 1, icono: 'engranaje',
    nombre: 'Sistemas a Medida', recurrencia: 'unico', precioDesde: 650000,
    tagline: 'Software de gestión adaptado 100% a tus procesos.',
    features: [
      'Relevamiento de tus procesos sin cargo',
      'Stock, turnos, facturación o lo que necesites',
      'Roles y permisos por usuario',
      'Reportes a medida',
      'Documentación y capacitación',
    ],
    destacado: false, activo: true, pagina: 'sistemas.html',
  },
];

const ICONOS = {
  basico: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/></svg>',
  estandar: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 20V12M12 20V6M19 20v-6"/></svg>',
  premium: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 8 4.5 3L12 5l4.5 6L21 8l-1.5 11h-15L3 8Z"/></svg>',
  usuarios: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.2"/><path d="M2.5 20c.7-3.4 3.4-5.5 6.5-5.5s5.8 2.1 6.5 5.5"/><circle cx="17.5" cy="8.5" r="2.4"/><path d="M16.2 14.7c2.4.3 4.3 2.1 4.8 4.8"/></svg>',
  movil: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M11 18.2h2"/></svg>',
  engranaje: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.5 5.5l-2 2M7.5 16.5l-2 2M18.5 18.5l-2-2M7.5 7.5l-2-2"/></svg>',
};
export function icono(nombre) { return ICONOS[nombre] || ICONOS.basico; }

const CHECK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M4 12.5 9.5 18 20 6"/></svg>';

let cacheProductos = null;

// Trae todos los productos desde Firestore; si falla o no está configurado,
// devuelve el fallback. Se cachea en memoria durante la sesión de la página.
export async function obtenerProductos() {
  if (cacheProductos) return cacheProductos;

  if (!firebaseListo) {
    cacheProductos = PRODUCTOS_FALLBACK;
    return cacheProductos;
  }

  try {
    const snap = await getDocs(collection(db, 'productos'));
    if (snap.empty) {
      cacheProductos = PRODUCTOS_FALLBACK;
      return cacheProductos;
    }
    const remotos = {};
    snap.forEach((d) => { remotos[d.id] = d.data(); });

    cacheProductos = PRODUCTOS_FALLBACK.map((base) => {
      const remoto = remotos[base.id];
      return remoto ? { ...base, ...remoto, id: base.id } : base;
    });
    return cacheProductos;
  } catch (err) {
    console.error('[VELT] No se pudo leer Firestore, usando datos de respaldo:', err);
    cacheProductos = PRODUCTOS_FALLBACK;
    return cacheProductos;
  }
}

export async function obtenerProductoPorId(id) {
  const todos = await obtenerProductos();
  return todos.find((p) => p.id === id) || PRODUCTOS_FALLBACK.find((p) => p.id === id);
}

export async function obtenerProductosPorCategoria(categoria) {
  const todos = await obtenerProductos();
  return todos.filter((p) => p.categoria === categoria).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
}

function etiquetaPrecio(p) {
  return p.recurrencia === 'mensual' ? `${formatearPrecio(p.precioDesde)}` : formatearPrecio(p.precioDesde);
}

// ───────────────────────────────────────────────────────────────
// Tarjeta de plan (estilo flyer: ícono, tagline, features, precio grande)
// ───────────────────────────────────────────────────────────────
function tarjetaPlan(p, { conLinkDetalle = false } = {}) {
  const cat = CATEGORIAS[p.categoria];
  const card = crear('div', { clase: `plan-card accent-${cat.accent}${p.destacado ? ' destacado' : ''}` });
  card.dataset.productoId = p.id;

  const featuresHtml = (p.features || [])
    .map((f) => `<li>${CHECK}<span>${f}</span></li>`)
    .join('');

  card.innerHTML = `
    ${p.destacado ? '<span class="plan-badge">Más elegido</span>' : ''}
    <div class="icon">${icono(p.icono)}</div>
    <h3 class="plan-nombre">${p.nombre}</h3>
    <p class="plan-tagline">${p.tagline || p.descripcionCorta || ''}${p.activo === false ? ' <span class="badge">bajo consulta</span>' : ''}</p>
    <ul class="plan-features">${featuresHtml}</ul>
    <div class="plan-precio">
      <span class="desde">desde</span>
      <span class="monto-num">${etiquetaPrecio(p)}</span>
      <span class="monto-rec">${p.recurrencia === 'mensual' ? 'mensual' : 'pago único'}</span>
    </div>
    <div class="plan-acciones">
      <button type="button" class="btn-agregar" data-agregar="${p.id}">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>
        Agregar a mi pedido
      </button>
      ${conLinkDetalle && p.pagina ? `<a href="${p.pagina}" class="ver-mas">Ver detalle →</a>` : ''}
    </div>
  `;
  return card;
}

// Catálogo del home: cada categoría con su header y sus planes
export async function renderCatalogoHome(contenedorId = 'catalogoHome') {
  const cont = $id(contenedorId);
  if (!cont) return;
  const productos = await obtenerProductos();
  cont.innerHTML = '';

  Object.entries(CATEGORIAS).forEach(([slug, cat]) => {
    const items = productos.filter((p) => p.categoria === slug).sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
    if (!items.length) return;

    const seccion = crear('div', { clase: 'categoria-bloque' });
    seccion.innerHTML = `
      <div class="categoria-head accent-${cat.accent}">
        <div>
          <span class="eyebrow">// ${cat.eyebrow}</span>
          <h3>${cat.nombre}</h3>
          <p class="categoria-tag">${cat.tag}</p>
        </div>
        <a href="${cat.pagina}" class="btn btn-outline">Ver ${cat.nombre.toLowerCase()} →</a>
      </div>
      <div class="planes-grid" id="grid-${slug}"></div>
    `;
    cont.appendChild(seccion);

    const grid = seccion.querySelector(`#grid-${slug}`);
    items.forEach((p) => grid.appendChild(tarjetaPlan(p, { conLinkDetalle: true })));
  });
}

// Grid de planes de UNA categoría (webs.html, marketing.html, etc.)
export async function renderProductosCategoria(categoria, contenedorId = 'gridCategoria') {
  const cont = $id(contenedorId);
  if (!cont) return;
  const items = await obtenerProductosPorCategoria(categoria);
  cont.innerHTML = '';
  items.forEach((p) => cont.appendChild(tarjetaPlan(p, { conLinkDetalle: false })));
}

// Botón flotante de WhatsApp genérico (mensaje neutro, sin producto específico)
export function activarWhatsappFlotante() {
  const btn = $id('whatsappFloat');
  if (!btn) return;
  btn.href = linkWhatsapp('Hola VELT! Quiero hacer una consulta sobre sus servicios.');
}

// Hidrata una página de detalle de UN producto: precio, banner de inactivo
// y el link de WhatsApp con el nombre/precio correctos.
export async function hidratarPaginaProducto(id) {
  const p = await obtenerProductoPorId(id);
  if (!p) return;

  const etiqueta = etiquetaPrecio(p) + (p.recurrencia === 'mensual' ? '/mes' : '');
  document.querySelectorAll('[data-precio-desde]').forEach((el) => { el.textContent = etiqueta; });

  const banner = $id('bannerInactivo');
  if (banner) banner.style.display = p.activo === false ? 'block' : 'none';

  const mensaje = mensajeConsultaServicio(p.nombre, p.precioDesde);
  document.querySelectorAll('[data-whatsapp-cta]').forEach((btn) => { btn.href = linkWhatsapp(mensaje); });

  return p;
}
