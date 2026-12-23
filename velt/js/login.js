// Ingreso al panel.
import { ADMIN_EMAIL, firebaseListo } from './firebase.js';
import { auth, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged } from './sesion.js';

const form = document.getElementById('form');
const aviso = document.getElementById('aviso');
const boton = form.querySelector('.btn');

const ERRORES = {
  'auth/invalid-email': 'Ese email no está bien escrito.',
  'auth/user-not-found': 'No hay ninguna cuenta con ese email.',
  'auth/wrong-password': 'La contraseña no es correcta.',
  'auth/invalid-credential': 'El email o la contraseña no son correctos.',
  'auth/too-many-requests': 'Hubo muchos intentos seguidos. Esperá unos minutos y probá de nuevo.',
  'auth/network-request-failed': 'No hay conexión. Revisá internet y probá de nuevo.',
};

function mostrar(texto, bien = false) {
  aviso.textContent = texto;
  aviso.classList.toggle('bien', bien);
  aviso.hidden = false;
}

if (!firebaseListo) {
  mostrar('No se pudo conectar. Recargá la página.');
  boton.disabled = true;
} else {
  onAuthStateChanged(auth, (persona) => { if (persona?.email === ADMIN_EMAIL) location.replace('admin.html'); });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  aviso.hidden = true;
  boton.disabled = true;
  boton.textContent = 'Entrando…';
  try {
    await signInWithEmailAndPassword(auth, form.email.value.trim(), form.clave.value);
    location.replace('admin.html');
  } catch (err) {
    mostrar(ERRORES[err.code] || 'No se pudo entrar. Probá de nuevo.');
    boton.disabled = false;
    boton.textContent = 'Entrar';
  }
});

document.getElementById('olvide').addEventListener('click', async () => {
  const email = form.email.value.trim();
  if (!email) { mostrar('Escribí tu email arriba y volvé a tocar acá.'); return; }
  try {
    await sendPasswordResetEmail(auth, email);
    mostrar('Te mandamos un email para cambiar la contraseña.', true);
  } catch (err) {
    mostrar(ERRORES[err.code] || 'No se pudo mandar el email. Probá de nuevo.');
  }
});
