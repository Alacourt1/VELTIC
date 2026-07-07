import { $id } from './utils/dom.js';

const PALABRAS = ['sistemas', 'apps', 'crm', 'webs', 'landing pages'];

export function iniciarTerminal() {
  const target = $id('typedTarget');
  if (!target) return;

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducir) {
    target.textContent = 'sistemas, apps, crm y webs';
    return;
  }

  let palabraIdx = 0;
  let charIdx = 0;
  let borrando = false;

  function tick() {
    const palabra = PALABRAS[palabraIdx];

    if (!borrando) {
      charIdx++;
      target.textContent = palabra.slice(0, charIdx);
      if (charIdx === palabra.length) {
        borrando = true;
        return setTimeout(tick, 1400);
      }
    } else {
      charIdx--;
      target.textContent = palabra.slice(0, charIdx);
      if (charIdx === 0) {
        borrando = false;
        palabraIdx = (palabraIdx + 1) % PALABRAS.length;
      }
    }
    setTimeout(tick, borrando ? 45 : 85);
  }
  tick();
}
