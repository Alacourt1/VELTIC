// ═══════════════════════════════════════════════════════════════
// firebase.js — única fuente de Firebase en todo el proyecto.
// Ningún otro archivo importa directamente desde gstatic.com.
// ═══════════════════════════════════════════════════════════════
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import {
  getFirestore, collection, getDocs, getDoc, doc, setDoc, deleteDoc, query, where,
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDEWrF9NFc_49R17kVlq_5yZrx7_hF9QE4",
  authDomain: "velt-web.firebaseapp.com",
  projectId: "velt-web",
  storageBucket: "velt-web.firebasestorage.app",
  messagingSenderId: "115541565024",
  appId: "1:115541565024:web:a5fdec536539fa962ded05",
  measurementId: "G-QNVJ3Z5B42",
};

// Si algo falla, el sitio sigue funcionando con los datos de respaldo.
export let firebaseListo = false;
export let app;
export let db;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  firebaseListo = true;
} catch (err) {
  console.error('[Veltic] Error al iniciar Firebase:', err);
}

export { collection, getDocs, getDoc, doc, setDoc, deleteDoc, query, where };

// Email de la única persona que puede entrar al panel.
export const ADMIN_EMAIL = "saveltic@gmail.com";
