// Barra de Veltic para las demos: el visitante pone el nombre de su negocio y lo ve en toda la web.
const WHATSAPP = '5493515460263';
const V = '<svg viewBox="0 0 680 590" aria-hidden="true"><path fill="#A9D4FF" d="M0 0H180L430 590H250Z"/><path fill="#fff" d="M500 0H680L430 590H250Z"/><g fill="#1D45FE" transform="translate(680 0) rotate(112.965)"><rect x="70" y="-2" width="30" height="96"/><rect x="178" y="-2" width="30" height="62"/><rect x="286" y="-2" width="30" height="96"/><rect x="394" y="-2" width="30" height="62"/></g></svg>';
const url = new URL(location.href);
const limpio = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 34);
const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let cfg = {};
let puesto = limpio(url.searchParams.get('n'));
export const nombre = () => puesto || cfg.generico;
const enlace = () => {
  const sistema = Boolean(cfg.cosa);
  const t = puesto
    ? `Hola Veltic! Probé ${cfg.cosa || 'la web para'} ${cfg.rubro} y ${sistema ? 'lo' : 'la'} quiero para ${puesto}. ¿Cómo seguimos?`
    : `Hola Veltic! Probé ${cfg.cosa || 'la web para'} ${cfg.rubro} y quiero ${sistema ? 'uno' : 'una'} así para mi negocio. ¿Cómo seguimos?`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
};

function pintar() {
  document.querySelectorAll('[data-nombre]').forEach((el) => { el.textContent = nombre(); });
  document.querySelectorAll('[data-quiero]').forEach((a) => { a.href = enlace(); });
  document.title = puesto ? `${puesto} | Demo de Veltic` : cfg.titulo;
  cfg.alCambiar?.(nombre());
}

export function iniciar(opciones) {
  cfg = { titulo: document.title, ...opciones };
  const barra = document.createElement('aside');
  barra.className = 'vt';
  barra.setAttribute('aria-label', 'Demo de Veltic');
  barra.innerHTML = `<a class="vt-logo" href="/" aria-label="Ir a la web de Veltic">${V}</a>
    <p><b>${cfg.frase || 'Esta web busca dueño.'}</b> <span>${cfg.bajada || `Es una demo para ${cfg.rubro}.`}</span></p>
    <label><span>${cfg.invita || 'Probala con tu nombre'}</span><input type="text" maxlength="34" autocomplete="organization" enterkeyhint="done" placeholder="${cfg.pista}" aria-label="${cfg.pista}"></label>
    <a class="vt-btn" data-quiero target="_blank" rel="noopener">${cfg.boton || 'La quiero'}</a>`;
  document.body.prepend(barra);
  const campo = barra.querySelector('input');
  campo.value = puesto;
  campo.addEventListener('input', () => {
    puesto = limpio(campo.value);
    if (puesto) url.searchParams.set('n', puesto); else url.searchParams.delete('n');
    try { history.replaceState(null, '', url); } catch { /* sin historial, sigue igual */ }
    pintar();
  });
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') campo.blur(); });
  addEventListener('scroll', () => barra.classList.toggle('corta', scrollY > 90 && document.activeElement !== campo), { passive: true });
  pintar();
}

// Muestra el pedido tal como le llegaría al dueño por WhatsApp.
export function mostrarPedido(lineas, texto) {
  let hoja = document.querySelector('.vt-hoja');
  if (!hoja) {
    hoja = document.createElement('dialog');
    hoja.className = 'vt-hoja';
    hoja.setAttribute('aria-labelledby', 'vt-h');
    document.body.append(hoja);
    hoja.addEventListener('click', (e) => { if (e.target === hoja || e.target.closest('[data-cerrar]')) hoja.close(); });
  }
  const hora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
  const cuerpo = lineas.filter(Boolean).map((l) => escapar(l).replace(/\*(.+?)\*/g, '<b>$1</b>')).join('\n');
  hoja.innerHTML = `<div class="vt-dos"><div class="vt-txt"><h2 id="vt-h">Así te llega el pedido.</h2><p>${texto}</p>
    <div class="vt-acc"><a class="vt-btn vt-blanco" data-quiero target="_blank" rel="noopener" href="${enlace()}">Quiero esta web</a><button class="vt-btn vt-hueco" type="button" data-cerrar>Seguir probando</button></div></div>
    <p class="vt-msj">${cuerpo}<time>${hora}</time></p></div>`;
  hoja.showModal();
}

export const pesos = (n) => `$${new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 }).format(n)}`;
