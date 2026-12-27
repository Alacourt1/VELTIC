// Planes y precios. Lo que se guarda en el panel (Firestore, colección
// "productos") pisa estos valores; si no hay conexión se muestran estos.
import { formatearPrecio, linkWhatsapp, mensajePlan, limpiar } from './utils/formato.js';

export const CATEGORIAS = {
  webs: { nombre: 'Webs', pagina: 'webs.html' },
  marketing: { nombre: 'Marketing', pagina: 'marketing.html' },
  crm: { nombre: 'CRM', pagina: 'crm.html' },
  apps: { nombre: 'Apps', pagina: 'apps.html' },
  sistemas: { nombre: 'Sistemas', pagina: 'sistemas.html' },
};

export const PLANES = [
  {"id": "webs-basico", "categoria": "webs", "orden": 1, "icono": "basico", "nombre": "Landing básica", "recurrencia": "unico", "precioDesde": 40000, "tagline": "Una página hecha a medida para que te encuentren y te escriban.", "features": ["Diseño hecho a medida de tu negocio, sin plantillas", "Botón de WhatsApp y formulario de contacto", "Se ve perfecta en celular y computadora", "Hosting anual incluido", "Entrega en 3 a 7 días"], "destacado": false, "activo": true},
  {"id": "webs-estandar", "categoria": "webs", "orden": 2, "icono": "estandar", "nombre": "Web completa", "recurrencia": "unico", "precioDesde": 70000, "tagline": "Menú, catálogo y tu propio panel, hechos a medida de tu negocio.", "features": ["Todo lo de la landing básica", "Menú de navegación a medida", "Catálogo de productos o servicios", "Hasta 5 secciones", "Panel de administrador para cambiar textos, fotos y precios vos mismo", "Google Maps, redes y WhatsApp integrados", "Hosting anual incluido"], "destacado": false, "activo": true},
  {"id": "webs-premium", "categoria": "webs", "orden": 3, "icono": "premium", "nombre": "E-commerce completo", "recurrencia": "unico", "precioDesde": 100000, "tagline": "Tu tienda online a medida: catálogo, carrito, usuarios y administración.", "features": ["Todo lo de la web completa", "Carrito y pedidos directo a tu WhatsApp", "Cuentas de usuario para tus clientes", "Gratis: el botón para bajarla como app en el celular", "Panel de administrador con ventas, stock, gastos y proveedores", "Marketing para promocionarla en tus redes"], "destacado": true, "activo": true},
  {"id": "marketing-basico", "categoria": "marketing", "orden": 1, "icono": "basico", "nombre": "Plan básico", "recurrencia": "mensual", "precioDesde": 30000, "tagline": "Ideal para emprendedores que están empezando.", "features": ["10 publicaciones al mes", "1 reel al mes", "Estrategia personalizada", "Reporte mensual de resultados"], "destacado": false, "activo": true},
  {"id": "marketing-estandar", "categoria": "marketing", "orden": 2, "icono": "estandar", "nombre": "Plan estándar", "recurrencia": "mensual", "precioDesde": 60000, "tagline": "Para marcas que quieren crecer y posicionarse.", "features": ["15 publicaciones al mes", "3 reels al mes", "Apoyo de infraestructura de marketing", "Rediseño de la página", "Reporte mensual de resultados"], "destacado": true, "activo": true},
  {"id": "marketing-premium", "categoria": "marketing", "orden": 3, "icono": "premium", "nombre": "Plan premium", "recurrencia": "mensual", "precioDesde": 90000, "tagline": "Solución completa para marcas que quieren liderar su mercado.", "features": ["25 publicaciones al mes", "5 reels al mes", "Rediseño de la página", "Web simple para promocionar tu marca", "Reporte y optimización continua"], "destacado": false, "activo": true},
  {"id": "crm-medida", "categoria": "crm", "orden": 1, "icono": "usuarios", "nombre": "CRM a medida", "recurrencia": "unico", "precioDesde": 250000, "tagline": "Gestioná clientes, ventas y seguimiento en un solo lugar.", "features": ["Base de clientes centralizada", "Embudo de ventas por etapas", "Historial de cada cliente", "Avisos para volver a contactar a cada cliente", "Reportes y estadísticas", "Capacitación para tu equipo", "Y las funciones que tu negocio necesite"], "destacado": true, "activo": true},
  {"id": "apps-medida", "categoria": "apps", "orden": 1, "icono": "movil", "nombre": "Apps móviles y web", "recurrencia": "unico", "precioDesde": 480000, "tagline": "Tu app a medida, instalable en el celular o lista para Play Store.", "features": ["App instalable sin pasar por tiendas (PWA)", "Notificaciones y modo offline básico", "Panel de administración incluido", "Login de usuarios (Google y/o email)", "Demo funcional temprana"], "destacado": false, "activo": true},
  {"id": "sistemas-medida", "categoria": "sistemas", "orden": 1, "icono": "engranaje", "nombre": "Sistemas a medida", "recurrencia": "unico", "precioDesde": 200000, "tagline": "Software de gestión adaptado 100% a tus tareas diarias.", "features": ["Relevamiento de tus procesos sin cargo", "Stock, turnos, ventas o lo que tu negocio necesite", "Cobros y facturación", "Control de gastos, ingresos y empleados", "Roles y permisos por usuario", "Reportes a medida", "Documentación y capacitación"], "destacado": true, "activo": true},
];

let cache = null;

export async function obtenerPlanes() {
  if (cache) return cache;
  try {
    const { db, firebaseListo, collection, getDocs, query, where } = await import('./firebase.js');
    if (!firebaseListo) return PLANES;
    const snap = await getDocs(query(collection(db, 'productos'), where('categoria', 'in', Object.keys(CATEGORIAS))));
    const guardados = {};
    snap.forEach((d) => { guardados[d.id] = d.data(); });
    cache = PLANES.map((base) => (guardados[base.id] ? { ...base, ...guardados[base.id], id: base.id } : base));
    return cache;
  } catch (err) {
    console.error('[Veltic] Sin conexión con el panel, muestro los precios de respaldo:', err);
    return PLANES;
  }
}

export const porOrden = (a, b) => (a.orden ?? 99) - (b.orden ?? 99);

// Una web de muestra para cada precio
const EJEMPLOS = { 'webs-basico': ['/demos/carpinteria/', 'Ver un ejemplo'], 'webs-estandar': ['/demos/remeras/', 'Ver un ejemplo'], 'webs-premium': ['index.html#trabajos', 'Ver las que hicimos'] };

export function tarjetaPlan(p) {
  const mensual = p.recurrencia === 'mensual';
  return `<article class="plan" data-plan="${p.id}">
    ${p.destacado ? `<span class="plan-sello">Recomendad${mensual ? 'o' : 'a'}</span>` : ''}
    <h3 class="plan-nombre">${limpiar(p.nombre)}</h3>
    <p class="plan-precio">${formatearPrecio(p.precioDesde)}</p>
    <p class="plan-pago">${mensual ? 'por mes' : 'un solo pago'}${p.activo === false ? ', en pausa' : ''}</p>
    <p class="plan-frase">${limpiar(p.tagline)}</p>
    <ul>${(p.features || []).map((f) => `<li>${limpiar(f)}</li>`).join('')}</ul>
    <a class="btn ${p.destacado ? 'btn-lleno' : 'btn-linea'}" href="${linkWhatsapp(mensajePlan(p))}" target="_blank" rel="noopener">Quiero ${mensual ? 'este' : 'esta'}</a>
    ${EJEMPLOS[p.id] ? `<a class="plan-ej" href="${EJEMPLOS[p.id][0]}">${EJEMPLOS[p.id][1]}</a>` : ''}
  </article>`;
}

// Completa todo lo que en la página depende de un precio.
export async function pintarPlanes() {
  const planes = await obtenerPlanes();
  document.querySelectorAll('[data-planes]').forEach((caja) => {
    const lista = planes.filter((p) => p.categoria === caja.dataset.planes).sort(porOrden);
    if (lista.length) caja.innerHTML = lista.map(tarjetaPlan).join('');
  });
  document.querySelectorAll('[data-precio]').forEach((el) => {
    const p = planes.find((x) => x.id === el.dataset.precio);
    if (p) el.textContent = formatearPrecio(p.precioDesde);
  });
  document.querySelectorAll('[data-pedir]').forEach((el) => {
    const p = planes.find((x) => x.id === el.dataset.pedir);
    if (p) el.href = linkWhatsapp(mensajePlan(p));
  });
  const regla = document.querySelector('[data-regla]');
  if (regla) {
    const webs = planes.filter((p) => p.categoria === 'webs').sort(porOrden);
    regla.innerHTML = webs.map((p, i) => `<span style="left:${(((i + 0.5) / webs.length) * 100).toFixed(2)}%">${Math.round(p.precioDesde / 1000)}</span>`).join('');
  }
  document.querySelectorAll('[data-pausado]').forEach((el) => {
    const p = planes.find((x) => x.id === el.dataset.pausado);
    el.hidden = !p || p.activo !== false;
  });
  return planes;
}
