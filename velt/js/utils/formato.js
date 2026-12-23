// Precio en pesos argentinos, sin decimales y sin espacio: $40.000
export function formatearPrecio(numero) {
  const n = Number(numero);
  return `$${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(Number.isFinite(n) ? n : 0)}`;
}

// WhatsApp de Veltic. Para Argentina wa.me necesita 54 + 9 + área + número.
export const WHATSAPP = '5493515460263';

export function linkWhatsapp(mensaje) {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

export const SALUDO = 'Hola Veltic! Vi la web y quiero hacerles una consulta.';
export const mensajePlan = (p) => `Hola Veltic! Me interesa ${p.nombre} (${formatearPrecio(p.precioDesde)}${p.recurrencia === 'mensual' ? ' por mes' : ''}). Mi negocio es: `;
export const mensajeMedida = (rubro) => (rubro ? `Hola Veltic! Quiero una web a medida de ${rubro}. ¿Cómo seguimos?` : 'Hola Veltic! Quiero una web a medida de mi negocio. ¿Cómo seguimos?');

// Evita que un texto cargado en el panel rompa la página.
export function limpiar(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
