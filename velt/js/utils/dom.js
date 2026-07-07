// Helpers DOM mínimos — evita repetir document.getElementById / querySelectorAll en cada módulo
export const $id = (id) => document.getElementById(id);
export const $qs = (sel, ctx = document) => ctx.querySelector(sel);
export const $qsa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

export function crear(tag, opts = {}) {
  const el = document.createElement(tag);
  if (opts.clase) el.className = opts.clase;
  if (opts.html !== undefined) el.innerHTML = opts.html;
  if (opts.texto !== undefined) el.textContent = opts.texto;
  if (opts.attrs) Object.entries(opts.attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}
