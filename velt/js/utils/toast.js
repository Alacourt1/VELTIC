import { $id, crear } from './dom.js';

function contenedor() {
  let c = $id('toastContainer');
  if (!c) {
    c = crear('div', { attrs: { id: 'toastContainer' } });
    document.body.appendChild(c);
  }
  return c;
}

export function toast(mensaje, tipo = 'ok', duracion = 3200) {
  const c = contenedor();
  const el = crear('div', { clase: `toast ${tipo}`, texto: mensaje });
  c.appendChild(el);
  setTimeout(() => el.remove(), duracion);
}
