// "Quién soy": texto y fotos que se cargan desde el panel.
// Se guardan en la colección "productos" con ids que empiezan con "sitio-",
// así no hace falta tocar las reglas de seguridad.
import { limpiar } from './utils/formato.js';

export const DOC_QUIEN = 'sitio-quien-soy';
export const FOTOS = ['sitio-foto-1', 'sitio-foto-2', 'sitio-foto-3'];

export async function leerQuien() {
  const { db, firebaseListo, doc, getDoc } = await import('./firebase.js');
  if (!firebaseListo) return null;
  const texto = await getDoc(doc(db, 'productos', DOC_QUIEN));
  const datos = texto.exists() ? texto.data() : {};
  const ids = (datos.fotos || []).filter((id) => FOTOS.includes(id));
  const fotos = await Promise.all(ids.map(async (id) => {
    const d = await getDoc(doc(db, 'productos', id));
    return d.exists() && /^data:image\//.test(d.data().img || '') ? { id, img: d.data().img, alt: d.data().alt || '' } : null;
  }));
  return { titulo: datos.titulo || '', texto: datos.texto || '', fotos: fotos.filter(Boolean) };
}

export async function pintarQuien(seccion) {
  try {
    const q = await leerQuien();
    if (!q) return;
    if (q.titulo) seccion.querySelector('h2').textContent = q.titulo;
    if (q.texto) {
      seccion.querySelector('[data-texto]').innerHTML = q.texto.split(/\n\s*\n/).map((t) => `<p>${limpiar(t.trim()).replace(/\n/g, '<br>')}</p>`).join('');
    }
    if (q.fotos.length) {
      const [primera, ...resto] = q.fotos;
      const img = (f) => `<img src="${f.img}" alt="${limpiar(f.alt)}" loading="lazy" decoding="async">`;
      const marco = seccion.querySelector('.quien-fotos');
      marco.innerHTML = img(primera) + (resto.length === 1 ? img(resto[0]) : resto.length ? `<div class="fila">${resto.map(img).join('')}</div>` : '');
      marco.hidden = false;
      seccion.querySelector('.caja').classList.remove('sin-fotos');
    }
  } catch (err) {
    console.error('[Veltic] No se pudo leer "Quién soy":', err);
  }
}
