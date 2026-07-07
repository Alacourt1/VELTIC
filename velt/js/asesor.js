import { $id } from './utils/dom.js';
import { obtenerProductos, CATEGORIAS, icono } from './catalogo.js';
import { formatearPrecio } from './utils/format.js';
import { actualizarUI } from './carrito.js';

// ───────────────────────────────────────────────────────────────
// Asesor rápido: 3 preguntas → recomendación de productos concreta.
// La lógica de recomendación es una tabla de decisión simple y
// transparente (nada de "IA"): cada combinación de respuestas
// mapea a ids reales del catálogo, así el precio mostrado siempre
// es el vigente en Firestore.
// ───────────────────────────────────────────────────────────────

const PREGUNTAS = [
  {
    id: 'presencia',
    texto: '¿Tu negocio ya tiene presencia online?',
    opciones: [
      { valor: 'nada', label: 'No, arranco de cero' },
      { valor: 'redes', label: 'Solo redes sociales' },
      { valor: 'web', label: 'Ya tengo web' },
    ],
  },
  {
    id: 'objetivo',
    texto: '¿Qué es lo que más te urge resolver?',
    opciones: [
      { valor: 'clientes', label: 'Conseguir más clientes' },
      { valor: 'vender', label: 'Vender online' },
      { valor: 'ordenar', label: 'Ordenar la gestión interna' },
    ],
  },
  {
    id: 'inversion',
    texto: '¿Qué inversión inicial tenés en mente?',
    opciones: [
      { valor: 'baja', label: 'Hasta $150.000' },
      { valor: 'media', label: '$150.000 a $400.000' },
      { valor: 'alta', label: 'Más de $400.000' },
    ],
  },
];

// Tabla de decisión: devuelve ids de producto del catálogo.
function recomendar(r) {
  const ids = [];

  if (r.objetivo === 'ordenar') {
    // Gestión interna: CRM si el presupuesto alcanza; sistema completo si es alto
    ids.push(r.inversion === 'alta' ? 'sistemas-medida' : 'crm-medida');
    if (r.presencia === 'nada' && r.inversion !== 'baja') ids.push('webs-basico');
  } else if (r.objetivo === 'vender') {
    if (r.inversion === 'baja') {
      ids.push('webs-basico', 'marketing-estandar');
    } else if (r.inversion === 'media') {
      ids.push('webs-premium');
    } else {
      ids.push('webs-premium', 'marketing-estandar');
    }
  } else {
    // objetivo: conseguir clientes
    if (r.presencia === 'nada') {
      ids.push('webs-basico', r.inversion === 'baja' ? 'marketing-basico' : 'marketing-estandar');
    } else if (r.presencia === 'redes') {
      ids.push('webs-basico', 'marketing-estandar');
    } else {
      // ya tiene web: el cuello de botella es visibilidad
      ids.push('marketing-premium', 'marketing-estandar');
    }
  }

  // sin duplicados, máximo 3
  return [...new Set(ids)].slice(0, 3);
}

const respuestas = {};
let pasoActual = 0;

function renderPaso(cont) {
  const total = PREGUNTAS.length;
  const pregunta = PREGUNTAS[pasoActual];

  cont.innerHTML = `
    <div class="asesor-progreso mono">${pasoActual + 1} / ${total}</div>
    <h3 class="asesor-pregunta">${pregunta.texto}</h3>
    <div class="asesor-opciones">
      ${pregunta.opciones.map((o) => `
        <button type="button" class="asesor-opcion" data-valor="${o.valor}">${o.label}</button>
      `).join('')}
    </div>
    ${pasoActual > 0 ? '<button type="button" class="asesor-volver" data-volver>← Volver</button>' : ''}
  `;

  cont.querySelectorAll('.asesor-opcion').forEach((btn) => {
    btn.addEventListener('click', () => {
      respuestas[pregunta.id] = btn.dataset.valor;
      if (pasoActual < total - 1) {
        pasoActual += 1;
        renderPaso(cont);
      } else {
        renderResultado(cont);
      }
    });
  });
  cont.querySelector('[data-volver]')?.addEventListener('click', () => {
    pasoActual -= 1;
    renderPaso(cont);
  });
}

async function renderResultado(cont) {
  cont.innerHTML = '<div class="asesor-progreso mono">calculando…</div>';

  const ids = recomendar(respuestas);
  const productos = await obtenerProductos();
  const recomendados = ids
    .map((id) => productos.find((p) => p.id === id))
    .filter(Boolean)
    .filter((p) => p.activo !== false);

  let totalUnico = 0;
  let totalMensual = 0;
  recomendados.forEach((p) => {
    if (p.recurrencia === 'mensual') totalMensual += Number(p.precioDesde);
    else totalUnico += Number(p.precioDesde);
  });

  const filasTotal = [];
  if (totalUnico > 0) filasTotal.push(`<strong>${formatearPrecio(totalUnico)}</strong> pago único`);
  if (totalMensual > 0) filasTotal.push(`<strong>${formatearPrecio(totalMensual)}/mes</strong> recurrente`);

  cont.innerHTML = `
    <div class="asesor-progreso mono">tu recomendación</div>
    <h3 class="asesor-pregunta">Para tu caso, arrancaría por acá:</h3>
    <div class="asesor-resultado">
      ${recomendados.map((p) => {
        const cat = CATEGORIAS[p.categoria];
        return `
        <div class="asesor-reco accent-${cat.accent}">
          <div class="icon">${icono(p.icono)}</div>
          <div class="asesor-reco-info">
            <strong>${p.nombre}</strong>
            <span>${p.tagline || ''}</span>
            <span class="mono asesor-reco-precio">Desde ${formatearPrecio(p.precioDesde)}${p.recurrencia === 'mensual' ? '/mes' : ''}</span>
          </div>
          <button type="button" class="btn btn-agregar" data-agregar="${p.id}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg>
            Agregar
          </button>
        </div>`;
      }).join('')}
    </div>
    <p class="asesor-total">Inversión estimada: ${filasTotal.join(' + ') || 'a definir'}</p>
    <div class="asesor-acciones">
      <button type="button" class="btn btn-primary" data-abrir-carrito>Ver mi pedido</button>
      <button type="button" class="btn btn-outline" data-reiniciar>Volver a empezar</button>
    </div>
  `;

  cont.querySelector('[data-reiniciar]')?.addEventListener('click', () => {
    pasoActual = 0;
    Object.keys(respuestas).forEach((k) => delete respuestas[k]);
    renderPaso(cont);
  });

  actualizarUI();
}

export function iniciarAsesor() {
  const cont = $id('asesorCard');
  if (!cont) return;
  renderPaso(cont);
}
