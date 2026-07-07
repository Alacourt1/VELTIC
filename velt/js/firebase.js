cat > /home/claude/velt/js/firebase.js << 'FBEOF'
// ═══════════════════════════════════════════════════════════════
// firebase.js — ÚNICA fuente de verdad de Firebase en todo el proyecto.
// Ningún otro archivo debe importar directamente desde gstatic.com.
// Configurado para el proyecto "velt-web".
// ═══════════════════════════════════════════════════════════════

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import {
  getFirestore, collection, getDocs, getDoc, doc, setDoc, updateDoc,
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut,
  sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/12.14.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDEWrF9NFc_49R17kVlq_5yZrx7_hF9QE4",
  authDomain: "velt-web.firebaseapp.com",
  projectId: "velt-web",
  storageBucket: "velt-web.firebasestorage.app",
  messagingSenderId: "115541565024",
  appId: "1:115541565024:web:a5fdec536539fa962ded05",
  measurementId: "G-QNVJ3Z5B42",
};

// Inicialización protegida: si algo falla, el sitio sigue funcionando
// con los datos de respaldo en vez de romperse en silencio.
export let firebaseListo = false;
let app, db, auth;

try {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  auth = getAuth(app);
  firebaseListo = true;
} catch (err) {
  console.error('[VELT] Error inicializando Firebase:', err);
}

export { db, auth };
export {
  collection, getDocs, getDoc, doc, setDoc, updateDoc,
  signInWithEmailAndPassword, onAuthStateChanged, signOut, sendPasswordResetEmail,
};

// Email del único usuario admin autorizado a entrar al panel.
export const ADMIN_EMAIL = "saveltic@gmail.com";
FBEOF
node --check /home/claude/velt/js/firebase.js && echo "sintaxis OK"
# Cross-check contra lo que importan los demás módulos
cd /home/claude/velt && python3 << 'EOF'
import re, glob
src = open("js/firebase.js").read()
exp = set()
for b in re.findall(r'export\s*\{([^}]+)\}', src):
    exp |= {n.strip() for n in b.split(',') if n.strip()}
exp |= set(re.findall(r'export (?:let|const)\s+([\w$]+)', src))
ok = True
for f in glob.glob("js/**/*.js", recursive=True) + glob.glob("*.html"):
    c = open(f).read()
    for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*['\"][^'\"]*firebase\.js['\"]", c):
        falt = [n.strip() for n in m.group(1).split(',') if n.strip() and n.strip() not in exp]
        if falt: print(f"❌ {f}: {falt}"); ok = False
print("cross-check de exports OK" if ok else "PROBLEMA")
EOF
cp /home/claude/velt/js/firebase.js /mnt/user-data/outputs/firebase.js
cp /home/claude/velt/js/firebase.js /mnt/user-data/outputs/velt/js/firebase.js