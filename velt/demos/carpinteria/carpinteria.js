import { iniciar, mostrarPedido, nombre } from '../veltic.js';

const $ = (s) => document.querySelector(s);

// Cada renglón toma el ancho de letra que necesita para llenar el espacio.
function ajustar() {
  document.querySelectorAll('.justo').forEach((caja) => {
    const cs = getComputedStyle(caja);
    const ancho = caja.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    [...caja.children].forEach((r) => {
      let a = 25; let b = 151;
      r.style.letterSpacing = '';
      for (let i = 0; i < 12; i += 1) {
        const m = (a + b) / 2;
        r.style.fontStretch = `${m}%`;
        if (r.getBoundingClientRect().width < ancho) a = m; else b = m;
      }
      r.style.fontStretch = `${a}%`;
      const falta = ancho - r.getBoundingClientRect().width;
      const letras = r.textContent.length;
      if (Math.abs(falta) > 1) r.style.letterSpacing = `${(falta / letras).toFixed(2)}px`;
    });
  });
}

// El dibujo del hueco sigue las medidas que se escriben.
const TIPOS = { Escaleras: 0, Placares: 1, Cocinas: 2, Bibliotecas: 3, Escritorios: 4 };
const cm = (id) => Math.max(+$(id).min, Math.min(+$(id).max, Math.round(+$(id).value) || +$(id).min));
function dibujar() {
  const [w, h, d] = ['#an', '#al', '#pr'].map(cm);
  const k = 268 / Math.max(w + d * 0.42, (h + d * 0.30) * 1.06);
  const W = w * k; const H = h * k; const dx = d * k * 0.42; const dy = d * k * 0.30;
  const x = (400 - W - dx) / 2 + 14; const y = (400 + H - dy) / 2 + 4;
  const cota = (x1, y1, x2, y2, t, tx, ty, an = 'middle') => {
    const v = Math.hypot(x2 - x1, y2 - y1) || 1; const nx = -(y2 - y1) / v * 8; const ny = (x2 - x1) / v * 8;
    return `<path d="M${x1} ${y1}L${x2} ${y2}M${x1 - nx} ${y1 - ny}l${2 * nx} ${2 * ny}M${x2 - nx} ${y2 - ny}l${2 * nx} ${2 * ny}" stroke="#17211F" stroke-width="2.5" fill="none"/><text x="${tx}" y="${ty}" text-anchor="${an}">${t}</text>`;
  };
  $('#plano').innerHTML = `<g stroke="#17211F" stroke-width="3" stroke-linejoin="round"><path d="M${x} ${y - H}l${dx} ${-dy}h${W}l${-dx} ${dy}z" fill="#FFD866"/><path d="M${x + W} ${y - H}l${dx} ${-dy}v${H}l${-dx} ${dy}z" fill="#E2A400"/><path d="M${x} ${y - H}h${W}v${H}h${-W}z" fill="#FFC21A"/></g>
    ${cota(x, y + 24, x + W, y + 24, `${w} cm`, x + W / 2, y + 52)}${cota(x - 22, y, x - 22, y - H, `${h}`, x - 34, y - H / 2 + 7, 'end')}${cota(x + W + 16, y + 6, x + W + dx + 16, y - dy + 6, `${d}`, x + W + dx / 2 + 28, y - dy / 2 + 26, 'start')}`;
}

document.querySelectorAll('.lista button').forEach((b) => b.addEventListener('click', () => {
  $('#tipo').selectedIndex = TIPOS[b.textContent];
  $('#hueco').scrollIntoView();
}));
$('#form').addEventListener('input', dibujar);
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  mostrarPedido([
    `*Consulta para ${nombre()}*`, '',
    `Hola! Necesito ${$('#tipo').value.replace(/^U/, 'u').replace(/^O/, 'o')}.`,
    `*Ancho:* ${cm('#an')} cm`, `*Alto:* ${cm('#al')} cm`, `*Fondo:* ${cm('#pr')} cm`, '', '¿Cuánto sale?',
  ], 'El cliente toca un botón y a vos te llega la consulta con las medidas. Sin preguntar tres veces lo mismo.');
});

iniciar({ rubro: 'una carpintería', generico: 'Quebracho', pista: 'Nombre de tu negocio', frase: 'Una web así sale $40.000.', bajada: 'Es un ejemplo para una carpintería.', invita: 'Probala con tu nombre' });
dibujar();
document.fonts.load('800 20px RF').then(ajustar);
new ResizeObserver(ajustar).observe($('.titulo'));
