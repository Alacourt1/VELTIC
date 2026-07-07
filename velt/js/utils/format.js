// Formateo de moneda en pesos argentinos, sin decimales
export function formatearPrecio(numero) {
  const n = Number(numero);
  if (Number.isNaN(n)) return '$0';
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(n);
}

// Número de WhatsApp de VELT (sin '+', formato internacional para wa.me)
export const WHATSAPP_NUMERO = '543515460263';

// Arma un link de wa.me con mensaje pre-cargado y codificado
export function linkWhatsapp(mensaje) {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`;
}

export function mensajeConsultaServicio(nombreServicio, precioDesde) {
  const precio = precioDesde ? ` (vi que arranca desde ${formatearPrecio(precioDesde)})` : '';
  return `Hola VELT! Quiero contratar el servicio de ${nombreServicio}${precio}. ¿Me pasan más info?`;
}
