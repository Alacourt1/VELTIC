// El hueco de la frase "Una web a medida de ____": la cinta mide lo que se
// escribe y el botón abre WhatsApp con el rubro puesto.
import { linkWhatsapp, mensajeMedida } from './utils/formato.js';

const EJEMPLOS = ['tu negocio', 'un kiosco', 'una peluquería', 'una ferretería', 'un local de ropa', 'tu negocio'];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function iniciarMedida(form) {
  const campo = form.querySelector('input');
  const hueco = form.querySelector('.hueco');
  const regla = document.createElement('span');
  regla.setAttribute('aria-hidden', 'true');
  regla.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:inherit;letter-spacing:inherit;left:0;top:0';
  hueco.append(regla);

  const medir = () => {
    regla.textContent = campo.value || campo.placeholder;
    const tope = form.clientWidth;
    const natural = Math.ceil(regla.getBoundingClientRect().width) + 14;
    // Si el rubro es largo, la letra se achica hasta que entra entero.
    const escala = Math.max(0.42, Math.min(1, tope / natural));
    const largo = Math.min(tope, Math.ceil(natural * escala));
    hueco.style.setProperty('--escala', escala.toFixed(3));
    campo.style.width = `${campo.value ? Math.max(largo, Math.min(tope, 240)) : largo}px`;
    hueco.style.setProperty('--largo', `${largo}px`);
  };

  campo.addEventListener('input', medir);
  addEventListener('resize', medir);
  document.fonts?.ready.then(medir);
  medir();

  // Una sola pasada de ejemplos, y se corta apenas la persona interviene.
  if (!quieto && form.dataset.ejemplos !== undefined) {
    let i = 0;
    const turno = setInterval(() => {
      i += 1;
      if (campo.value || document.activeElement === campo || i >= EJEMPLOS.length) {
        campo.placeholder = EJEMPLOS[0];
        clearInterval(turno);
      } else {
        campo.placeholder = EJEMPLOS[i];
      }
      medir();
    }, 1900);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = document.createElement('a');
    a.href = linkWhatsapp(mensajeMedida(campo.value.trim()));
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  });
}
