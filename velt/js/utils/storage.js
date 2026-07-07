// Wrapper de localStorage — el carrito necesita persistir entre páginas
// (es un sitio multi-página, no una SPA), así que localStorage es lo correcto acá.
const PREFIJO = 'velt:';

export function guardar(clave, valor) {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor));
    return true;
  } catch (err) {
    console.error('[VELT storage] No se pudo guardar', clave, err);
    return false;
  }
}

export function leer(clave, porDefecto = null) {
  try {
    const raw = localStorage.getItem(PREFIJO + clave);
    if (raw === null) return porDefecto;
    return JSON.parse(raw);
  } catch (err) {
    console.error('[VELT storage] No se pudo leer', clave, err);
    return porDefecto;
  }
}

export function borrar(clave) {
  try {
    localStorage.removeItem(PREFIJO + clave);
  } catch (err) {
    console.error('[VELT storage] No se pudo borrar', clave, err);
  }
}
