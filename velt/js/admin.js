import {
  db, auth, firebaseListo, ADMIN_EMAIL,
  collection, getDocs, doc, setDoc,
  onAuthStateChanged, signOut,
} from './firebase.js';
import { $id, $qs, $qsa, crear } from './utils/dom.js';
import { toast } from './utils/toast.js';
import { formatearPrecio } from './utils/format.js';
import { PRODUCTOS_FALLBACK, CATEGORIAS } from './catalogo.js';

const authGate = $id('authGate');
const panelReal = $id('panelReal');

function mostrarPanel(user) {
  authGate.style.display = 'none';
  panelReal.style.display = 'grid';
  const userEl = $id('adminUserEmail');
  if (userEl) userEl.textContent = user.email;
}

function gateMensaje(html) {
  authGate.innerHTML = html;
}

// ─── Gate de autenticación ───
if (!firebaseListo) {
  gateMensaje(`
    <div style="max-width:420px;text-align:center;padding:0 1.5rem;">
      <p class="mono" style="color:var(--pink);margin-bottom:0.8rem;">Firebase todavía no está configurado</p>
      <p style="color:var(--text-muted);font-size:var(--fs-sm);">
        Completá <code class="mono">js/firebase.js</code> con los datos de tu proyecto de Firebase
        y creá el usuario admin en Firebase Authentication. Revisá el README.md, sección 1 y 2.
      </p>
    </div>
  `);
} else {
  onAuthStateChanged(auth, (user) => {
    if (!user || user.email !== ADMIN_EMAIL) {
      signOut(auth).finally(() => { location.href = 'login.html'; });
      return;
    }
    mostrarPanel(user);
    iniciarAdmin();
  });
}

// ─── Sidebar / navegación entre secciones ───
function iniciarNavAdmin() {
  const botones = $qsa('.admin-nav button');
  const secciones = $qsa('.admin-section');
  botones.forEach((btn) => {
    btn.addEventListener('click', () => {
      botones.forEach((b) => b.classList.remove('active'));
      secciones.forEach((s) => s.classList.remove('activa'));
      btn.classList.add('active');
      $id(btn.dataset.sec).classList.add('activa');
      $id('adminSidebar')?.classList.remove('abierto');
    });
  });

  $id('adminMenuToggle')?.addEventListener('click', () => {
    $id('adminSidebar')?.classList.toggle('abierto');
  });

  $id('btnLogout')?.addEventListener('click', () => {
    signOut(auth).finally(() => { location.href = 'login.html'; });
  });
}

// ─── Carga de productos (Firestore + fallback) para edición ───
async function cargarProductosAdmin() {
  let remotos = {};
  try {
    const snap = await getDocs(collection(db, 'productos'));
    snap.forEach((d) => { remotos[d.id] = d.data(); });
  } catch (err) {
    console.error('[VELT admin] Error leyendo Firestore:', err);
    toast('No se pudo conectar con Firestore. Revisá las reglas de seguridad.', 'error');
  }

  return PRODUCTOS_FALLBACK.map((base) => {
    const remoto = remotos[base.id];
    return remoto ? { ...base, ...remoto, id: base.id } : { ...base, _sinGuardar: true };
  });
}

function tarjetaEdicion(p) {
  const cat = CATEGORIAS[p.categoria];
  const el = crear('details', { clase: 'servicio-edit' });
  el.innerHTML = `
    <summary>
      <span>${p.nombre} <span class="badge" style="margin-left:6px;">${cat.nombre}</span></span>
      <span class="estado ${p.activo === false ? 'off' : 'on'}">${p.activo === false ? 'pausado' : 'activo'}</span>
    </summary>
    <form class="form-servicio" data-id="${p.id}" style="margin-top:1.4rem;">
      <div class="campo">
        <label>Nombre visible</label>
        <input type="text" name="nombre" value="${p.nombre}" required>
      </div>
      <div class="campo">
        <label>Frase corta (aparece debajo del nombre del plan)</label>
        <input type="text" name="tagline" value="${(p.tagline || '').replace(/"/g, '&quot;')}" required>
      </div>
      <div class="campo">
        <label>Características (una por línea)</label>
        <textarea name="features" rows="6" required>${(p.features || []).join('\n')}</textarea>
        <p class="ayuda">Cada línea se muestra como un ítem con tilde en la tarjeta del plan.</p>
      </div>
      <div class="switch-row">
        <label class="switch">
          <input type="checkbox" name="destacado" ${p.destacado ? 'checked' : ''}>
          <span class="track"></span><span class="thumb"></span>
        </label>
        <span style="font-size:var(--fs-sm);color:var(--text-muted);">Marcar como "Más elegido" (borde brillante y badge)</span>
      </div>
      <div class="campo-row">
        <div class="campo">
          <label>Precio desde (ARS)</label>
          <input type="number" name="precioDesde" min="0" step="1000" value="${p.precioDesde}" required>
        </div>
        <div class="campo">
          <label>Orden dentro de ${cat.nombre}</label>
          <input type="number" name="orden" min="1" step="1" value="${p.orden}" required>
        </div>
      </div>
      <div class="campo">
        <label>Recurrencia</label>
        <select name="recurrencia" style="width:100%;padding:0.75em 0.9em;background:rgba(255,255,255,0.03);border:1px solid var(--border-strong);border-radius:var(--radius-sm);font-size:var(--fs-base);">
          <option value="unico" ${p.recurrencia !== 'mensual' ? 'selected' : ''}>Pago único</option>
          <option value="mensual" ${p.recurrencia === 'mensual' ? 'selected' : ''}>Mensual (recurrente)</option>
        </select>
      </div>
      <div class="switch-row">
        <label class="switch">
          <input type="checkbox" name="activo" ${p.activo === false ? '' : 'checked'}>
          <span class="track"></span><span class="thumb"></span>
        </label>
        <span style="font-size:var(--fs-sm);color:var(--text-muted);">Producto visible y ofrecido activamente</span>
      </div>
      <p style="font-size:var(--fs-xs);color:var(--text-dim);margin-bottom:1rem;">
        Vista previa del precio: <strong class="mono" data-preview>${formatearPrecio(p.precioDesde)}</strong>
      </p>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary">Guardar cambios</button>
        <a class="btn btn-outline" href="${p.pagina || cat.pagina}" target="_blank" rel="noopener">Ver página pública ↗</a>
      </div>
    </form>
  `;

  const form = $qs('form', el);
  const precioInput = $qs('input[name="precioDesde"]', form);
  const preview = $qs('[data-preview]', form);
  precioInput.addEventListener('input', () => {
    preview.textContent = formatearPrecio(precioInput.value || 0);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const datos = {
      nombre: fd.get('nombre').trim(),
      tagline: fd.get('tagline').trim(),
      features: fd.get('features').split('\n').map((l) => l.trim()).filter(Boolean),
      precioDesde: Number(fd.get('precioDesde')),
      orden: Number(fd.get('orden')),
      recurrencia: fd.get('recurrencia'),
      activo: fd.get('activo') === 'on',
      destacado: fd.get('destacado') === 'on',
      categoria: p.categoria,
      icono: p.icono,
    };
    const btn = $qs('button[type="submit"]', form);
    btn.disabled = true;
    btn.textContent = 'Guardando...';
    try {
      await setDoc(doc(db, 'productos', p.id), datos, { merge: true });
      toast(`${datos.nombre} actualizado ✓`, 'ok');
      const estadoEl = $qs('.estado', el);
      estadoEl.textContent = datos.activo ? 'activo' : 'pausado';
      estadoEl.className = `estado ${datos.activo ? 'on' : 'off'}`;
    } catch (err) {
      console.error(err);
      toast('Error al guardar. Revisá las reglas de Firestore.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar cambios';
    }
  });

  return el;
}

function renderStats(productos) {
  const activos = productos.filter((p) => p.activo !== false).length;
  const promedio = productos.reduce((acc, p) => acc + Number(p.precioDesde || 0), 0) / productos.length;
  const masEconomico = productos.slice().sort((a, b) => a.precioDesde - b.precioDesde)[0];

  $id('statServicios').textContent = productos.length;
  $id('statActivos').textContent = activos;
  $id('statPromedio').textContent = formatearPrecio(Math.round(promedio));
  $id('statEconomico').textContent = `${masEconomico.nombre} · ${formatearPrecio(masEconomico.precioDesde)}`;
}

async function iniciarAdmin() {
  iniciarNavAdmin();
  const productos = await cargarProductosAdmin();

  const cont = $id('listaServicios');
  cont.innerHTML = '';

  Object.entries(CATEGORIAS).forEach(([slug, cat]) => {
    const items = productos.filter((p) => p.categoria === slug).sort((a, b) => a.orden - b.orden);
    if (!items.length) return;
    const encabezado = crear('h3', {
      clase: 'mono',
      texto: cat.nombre,
      attrs: { style: 'font-size:var(--fs-sm);text-transform:uppercase;letter-spacing:0.08em;color:var(--text-dim);margin:1.6rem 0 0.8rem;' },
    });
    cont.appendChild(encabezado);
    items.forEach((p) => cont.appendChild(tarjetaEdicion(p)));
  });

  renderStats(productos);

  const hayNuevos = productos.some((p) => p._sinGuardar);
  const seedBox = $id('seedBox');
  if (seedBox) seedBox.style.display = hayNuevos ? 'block' : 'none';

  $id('btnSeed')?.addEventListener('click', async () => {
    const btn = $id('btnSeed');
    btn.disabled = true;
    btn.textContent = 'Cargando...';
    try {
      await Promise.all(PRODUCTOS_FALLBACK.map((p) => setDoc(doc(db, 'productos', p.id), p, { merge: true })));
      toast('Datos de ejemplo cargados en Firestore ✓', 'ok');
      location.reload();
    } catch (err) {
      console.error(err);
      toast('No se pudo escribir en Firestore. Revisá las reglas de seguridad.', 'error');
      btn.disabled = false;
      btn.textContent = 'Cargar datos de ejemplo';
    }
  });
}
