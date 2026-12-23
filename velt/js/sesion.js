// Ingreso al panel (solo lo usan login.html y admin.html).
import { app, firebaseListo } from './firebase.js';
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

export const auth = firebaseListo ? getAuth(app) : null;
export { signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail };
