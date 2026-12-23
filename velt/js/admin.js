// Panel de Veltic: planes y precios + "Quién soy" (texto y fotos).
import { db, firebaseListo, ADMIN_EMAIL, collection, getDocs, doc, getDoc, setDoc, deleteDoc, query, where } from './firebase.js';
import { auth, onAuthStateChanged, signOut } from './sesion.js';
import { PLANES, CATEGORIAS, porOrden } from './catalogo.js';
import { DOC_QUIEN, FOTOS } from './quien.js';
import { formatearPrecio, limpiar } from './utils/formato.js';
import { achicarFoto } from './utils/foto.js';

const $ = (s, c = document) => c.querySelector(s);
const espera = $('#espera');
const panel = $('#panel');

let turno;
function avisar(texto, mal = false) {
  const p = $('#pasaje');
  p.textContent = texto;
  p.className = `pasaje visible${mal ? ' mal' : ''}`;
  clearTimeout(turno);
  turno = setTimeout(() => { p.className = 'pasaje'; }, 3600);
}

if (!firebaseListo) {
  espera.textContent = 'No se pudo conectar con la base de datos. Recargá la página.';
} else {
  onAuthStateChanged(auth, (persona) => {
    if (!persona || persona.email !== ADMIN_EMAIL) {
      signOut(auth).finally(() => { location.replace('login.html'); });
      return;
    }
    $('#cuenta').textContent = persona.email;
    espera.hidden = true;
    panel.hidden = false;
    armarPlanes();
    armarQuien();
  });
}

$('#salir').addEventListener('click', () => signOut(auth).finally(() => location.replace('login.html')));

const solapas = [...document.querySelectorAll('.solapas button')];
solapas.forEach((b) => b.addEventListener('click', () => {
  solapas.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  document.querySelectorAll('.hoja').forEach((h) => { h.hidden = h.id !== b.getAttribute('aria-controls'); });
}));

/* ── Planes y precios ── */
async function armarPlanes() {
  const guardados = {};
  try {
    const snap = await getDocs(query(collection(db, 'productos'), where('categoria', 'in', Object.keys(CATEGORIAS))));
    snap.forEach((d) => { guardados[d.id] = d.data(); });
  } catch (err) {
    console.error(err);
    avisar('No pude leer los precios guardados. Revisá la conexión.', true);
  }
  const planes = PLANES.map((p) => ({ ...p, ...(guardados[p.id] || {}), id: p.id }));
  const caja = $('#lista-planes');
  caja.innerHTML = '';
  Object.entries(CATEGORIAS).forEach(([slug, cat]) => {
    const h = document.createElement('h2');
    h.textContent = cat.nombre;
    caja.append(h, ...planes.filter((p) => p.categoria === slug).sort(porOrden).map(fichaPlan));
  });
}

function resumen(p) {
  return `<strong>${limpiar(p.nombre)}</strong>${p.activo === false ? '<em>en pausa</em>' : ''}<b>${formatearPrecio(p.precioDesde)}${p.recurrencia === 'mensual' ? ' por mes' : ''}</b>`;
}

function fichaPlan(p) {
  const d = document.createElement('details');
  d.className = 'ficha';
  d.innerHTML = `<summary>${resumen(p)}</summary>
    <form>
      <div class="dos">
        <div class="campo"><label for="n-${p.id}">Nombre</label><input id="n-${p.id}" name="nombre" required maxlength="60" value="${limpiar(p.nombre)}"></div>
        <div class="campo"><label for="m-${p.id}">Precio en pesos</label><input id="m-${p.id}" name="precioDesde" type="number" inputmode="numeric" min="0" step="1" required value="${Number(p.precioDesde)}"></div>
      </div>
      <div class="campo"><label for="t-${p.id}">Frase corta</label><input id="t-${p.id}" name="tagline" maxlength="140" value="${limpiar(p.tagline || '')}"></div>
      <div class="campo"><label for="f-${p.id}">Qué incluye</label><textarea id="f-${p.id}" name="features" rows="${Math.max(5, (p.features || []).length + 1)}">${limpiar((p.features || []).join('\n'))}</textarea><small>Un renglón por cada cosa.</small></div>
      <div class="dos">
        <div class="campo"><label for="r-${p.id}">Cómo se paga</label><select id="r-${p.id}" name="recurrencia"><option value="unico"${p.recurrencia !== 'mensual' ? ' selected' : ''}>Un solo pago</option><option value="mensual"${p.recurrencia === 'mensual' ? ' selected' : ''}>Todos los meses</option></select></div>
        <div class="campo"><label for="o-${p.id}">Orden en ${CATEGORIAS[p.categoria].nombre}</label><input id="o-${p.id}" name="orden" type="number" min="1" step="1" value="${Number(p.orden) || 1}"></div>
      </div>
      <label class="tilde"><input type="checkbox" name="destacado"${p.destacado ? ' checked' : ''}> Marcar como recomendado</label>
      <label class="tilde"><input type="checkbox" name="activo"${p.activo === false ? '' : ' checked'}> Se está ofreciendo</label>
      <button class="btn btn-lleno">Guardar</button>
    </form>`;
  const form = $('form', d);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const datos = {
      nombre: f.get('nombre').trim(),
      tagline: f.get('tagline').trim(),
      features: f.get('features').split('\n').map((x) => x.trim()).filter(Boolean),
      precioDesde: Number(f.get('precioDesde')),
      orden: Number(f.get('orden')) || 1,
      recurrencia: f.get('recurrencia'),
      activo: f.has('activo'),
      destacado: f.has('destacado'),
      categoria: p.categoria,
      icono: p.icono,
    };
    const b = $('button', form);
    b.disabled = true;
    b.textContent = 'Guardando…';
    try {
      await setDoc(doc(db, 'productos', p.id), datos, { merge: true });
      Object.assign(p, datos);
      $('summary', d).innerHTML = resumen(p);
      avisar(`${datos.nombre}: guardado`);
    } catch (err) {
      console.error(err);
      avisar('No se guardó. Volvé a intentar en un momento.', true);
    }
    b.disabled = false;
    b.textContent = 'Guardar';
  });
  return d;
}

/* ── Quién soy ── */
const fotos = {}; // id → { img, alt, cambio }

function pintarFoto(id) {
  const caja = document.querySelector(`[data-foto="${id}"]`);
  const marco = $('.marco', caja);
  const f = fotos[id];
  $('img', marco)?.remove();
  marco.classList.toggle('con-foto', Boolean(f?.img));
  if (f?.img) {
    const img = new Image();
    img.src = f.img;
    img.alt = '';
    marco.prepend(img);
  }
  $('[data-quitar]', caja).hidden = !f?.img;
}

async function armarQuien() {
  const form = $('#form-quien');
  FOTOS.forEach((id, i) => {
    const caja = document.createElement('div');
    caja.className = 'foto';
    caja.dataset.foto = id;
    caja.innerHTML = `<label class="marco"><span>${i ? 'Agregar otra foto' : 'Agregar tu foto principal'}</span><input type="file" accept="image/*" aria-label="Foto ${i + 1}"></label>
      <input type="text" maxlength="120" placeholder="Qué se ve en la foto" aria-label="Descripción de la foto ${i + 1}">
      <button type="button" class="enlace" data-quitar hidden>Quitar foto</button>`;
    $('.fotos', form).append(caja);
    fotos[id] = { img: '', alt: '', cambio: false };
    $('input[type=file]', caja).addEventListener('change', async (e) => {
      const archivo = e.target.files[0];
      e.target.value = '';
      if (!archivo) return;
      try {
        fotos[id].img = await achicarFoto(archivo);
        fotos[id].cambio = true;
        pintarFoto(id);
      } catch (err) {
        console.error(err);
        avisar('No pude leer esa foto. Probá con un JPG o un PNG.', true);
      }
    });
    $('input[type=text]', caja).addEventListener('input', (e) => { fotos[id].alt = e.target.value; fotos[id].cambio = true; });
    $('[data-quitar]', caja).addEventListener('click', () => { fotos[id] = { img: '', alt: '', cambio: true }; $('input[type=text]', caja).value = ''; pintarFoto(id); });
  });

  try {
    const d = await getDoc(doc(db, 'productos', DOC_QUIEN));
    if (d.exists()) {
      form.titulo.value = d.data().titulo || form.titulo.value;
      form.texto.value = d.data().texto || form.texto.value;
      await Promise.all((d.data().fotos || []).filter((id) => FOTOS.includes(id)).map(async (id) => {
        const f = await getDoc(doc(db, 'productos', id));
        if (!f.exists()) return;
        fotos[id] = { img: f.data().img || '', alt: f.data().alt || '', cambio: false };
        document.querySelector(`[data-foto="${id}"] input[type=text]`).value = fotos[id].alt;
        pintarFoto(id);
      }));
    }
  } catch (err) {
    console.error(err);
    avisar('No pude leer lo que tenías guardado en “Quién soy”.', true);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = $('button[type=submit]', form);
    b.disabled = true;
    b.textContent = 'Guardando…';
    try {
      for (const id of FOTOS) {
        const f = fotos[id];
        if (f.cambio && f.img) await setDoc(doc(db, 'productos', id), { categoria: 'sitio', img: f.img, alt: f.alt.trim() });
      }
      await setDoc(doc(db, 'productos', DOC_QUIEN), {
        categoria: 'sitio',
        titulo: form.titulo.value.trim(),
        texto: form.texto.value.trim(),
        fotos: FOTOS.filter((id) => fotos[id].img),
      });
      // Las fotos quitadas se borran al final, cuando la página ya no las usa.
      for (const id of FOTOS) {
        if (fotos[id].cambio && !fotos[id].img) await deleteDoc(doc(db, 'productos', id)).catch(() => {});
        fotos[id].cambio = false;
      }
      avisar('Listo, ya se ve en la web');
    } catch (err) {
      console.error(err);
      avisar('No se guardó. Volvé a intentar en un momento.', true);
    }
    b.disabled = false;
    b.textContent = 'Guardar';
  });
}
