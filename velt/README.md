# VELT — sitio + carrito + panel admin

Sitio de VELT (Webs, Marketing, CRM, Apps y Sistemas) con carrito de pedido que
arma un mensaje de WhatsApp, y panel de administración para editar precios sin
tocar código. Arquitectura: HTML/CSS/JS vanilla + Firebase (Firestore + Auth) + PWA instalable.

El sitio **funciona igual sin Firebase configurado**: usa el catálogo de ejemplo
hardcodeado en `js/catalogo.js`. Para que el panel admin pueda guardar cambios
reales, seguí estos pasos una sola vez.

---

## Qué cambió en esta versión (identidad "Electric Night" + planes)

- **Identidad alineada a la gráfica de marca de VELT** (los flyers de Instagram):
  fondo azul marino profundo, acentos azul eléctrico con glow, tipografía Poppins
  pesada en títulos. Cada categoría tiene su tono dentro de la familia azul.
- **Catálogo por planes, como en los flyers**: Webs y Marketing ahora ofrecen
  3 planes cada uno (Básico / Estándar / Premium) con sus características a la
  vista, ícono, tagline y el badge **"Más elegido"** con borde brillante en el
  plan destacado. Marketing usa los precios reales del flyer: $45.000 / $75.000
  / $100.000 mensuales con sus publicaciones y reels.
- **Admin ampliado**: ahora también editás la frase corta (tagline), las
  características (una por línea) y qué plan lleva el badge "Más elegido".
- ⚠️ **Los ids de Firestore cambiaron** (webs-basico, webs-estandar, webs-premium,
  marketing-basico, marketing-estandar, marketing-premium; crm-medida, apps-medida
  y sistemas-medida siguen igual). Si ya habías cargado datos: entrá al admin y
  tocá "Cargar datos de ejemplo" de nuevo. Los documentos viejos que queden en
  Firestore no molestan (el sitio los ignora), pero podés borrarlos desde la
  consola de Firebase si querés prolijidad.

## Cambios de versiones anteriores

- **Catálogo reorganizado en 5 categorías bien marcadas**: Webs (Landing Page,
  Sitio Institucional, Tienda Online), Marketing (Redes Sociales, Ads, SEO —
  sección nueva, con precios de ejemplo para ajustar), CRM, Apps y Sistemas.
  Cada producto es individual y se agrega al pedido por separado.
- **Carrito de pedido**: cada producto tiene un botón "Agregar". El ícono de
  carrito en la barra de navegación abre un panel lateral con lo elegido, el
  total (separando pago único de recurrencia mensual) y un botón que arma un
  mensaje prolijo y lo manda por WhatsApp.
- **PWA realmente instalable**: se separó el registro del service worker en un
  script independiente de los módulos de Firebase (así no se cae en silencio
  si Firebase falla), se agregó un botón visible "Instalar app" que aparece
  cuando el navegador lo permite (Android/Chrome/Edge), instrucciones manuales
  para iPhone (Safari no ofrece instalación automática) y se corrigieron los
  íconos maskable para que Android no recorte el logo.
- **Ajustes de mobile**: botones e íconos con tamaño de toque cómodo, el panel
  de precio ya no queda "pegado" (sticky) en pantallas angostas, y el drawer
  del carrito ocupa todo el ancho en celulares chicos.

---

## 1. Crear el proyecto de Firebase

1. Andá a [console.firebase.google.com](https://console.firebase.google.com) → **Crear proyecto**.
2. Dentro del proyecto: **Compilación → Firestore Database** → Crear base de datos → modo producción → elegí una región (ej: `southamerica-east1`).
3. **Compilación → Authentication** → pestaña "Sign-in method" → habilitá **Correo electrónico/contraseña**.
4. En **Configuración del proyecto → General**, sección "Tus apps" → creá una app web (ícono `</>`). Te muestra un objeto `firebaseConfig`.
5. Copiá ese objeto y pegalo en `js/firebase.js`, reemplazando el bloque `firebaseConfig` que dice `"REEMPLAZAR_..."`.

## 2. Crear tu usuario admin

1. En **Authentication → Users → Add user**, creá un usuario con tu email y una contraseña.
2. Abrí `js/firebase.js` y cambiá la constante `ADMIN_EMAIL` por ese mismo email exacto.

## 3. Reglas de seguridad de Firestore

En **Firestore Database → Reglas**, pegá esto y publicá:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /productos/{productoId} {
      allow read: if true;                 // cualquiera puede ver precios (sitio público)
      allow write: if request.auth != null // solo un usuario logueado
                   && request.auth.token.email == "TU_EMAIL_ADMIN_ACA";
    }
  }
}
```

Reemplazá `TU_EMAIL_ADMIN_ACA` por el mismo email que pusiste en `ADMIN_EMAIL`.

## 4. Cargar los datos de ejemplo

1. Abrí `login.html` en el sitio ya desplegado e iniciá sesión con tu usuario admin.
2. En **Resumen**, tocá **"Cargar datos de ejemplo"** una vez. Esto crea en Firestore los 9 productos (repartidos en las 5 categorías) con los precios de ejemplo.
3. A partir de ahí, editá lo que necesites desde **Servicios y precios**.

---

## Cómo funciona el carrito

- Cada tarjeta de producto tiene un botón **"Agregar"**. Al tocarlo, queda guardado en el navegador del visitante (no en Firestore) usando `localStorage` — persiste si navega entre páginas, se borra si limpia datos del navegador.
- El ícono de carrito (arriba a la derecha) muestra cuántos productos hay elegidos y abre el panel lateral con el detalle.
- El botón **"Pedir por WhatsApp"** arma un mensaje con cada producto, su categoría y precio, separa el total de pago único del total mensual (si hay algún servicio de Marketing recurrente elegido), y abre WhatsApp con todo precargado.
- No hay "carritos" compartidos ni base de datos de pedidos — es solo una forma prolija de armar el mensaje de WhatsApp. Si más adelante querés guardar los pedidos en Firestore para tener un historial, pedime ayuda con eso.

## Cómo cambiar los precios día a día

1. Entrá a `tu-sitio.com/login.html` con tu email y contraseña de admin.
2. Sección **Servicios y precios** → los productos están agrupados por categoría → abrí el que querés tocar → cambiá precio, descripción corta, orden, recurrencia (pago único o mensual) o estado (activo/pausado) → **Guardar cambios**.
3. El cambio se refleja al instante en el sitio público (no hace falta redesplegar). Los visitantes lo ven al recargar la página.

> El texto largo, las características (bullets) y las imágenes de cada página
> de producto están en el HTML (`landing-page.html`, `crm.html`, etc.), no en
> el panel. Son cambios menos frecuentes — pedime ayuda cuando los necesites tocar.

## Cómo cambiar el número de WhatsApp

Editá la constante `WHATSAPP_NUMERO` en `js/utils/format.js`.

## Cómo agregar un producto nuevo

- Si es dentro de **Webs** o **Marketing** (categorías con varios productos), solo hay que sumarlo al array `PRODUCTOS_FALLBACK` en `js/catalogo.js` — aparece automático en esa página de categoría y en el home. Pedime ayuda y lo hacemos juntos.
- Si es una categoría nueva (una sexta, distinta a Webs/Marketing/CRM/Apps/Sistemas) hay más piezas para armar (página propia, color de acento, etc.) — decime qué necesitás y te ayudo con eso también.

---

## Sobre la instalación como PWA

- En **Android (Chrome/Edge)**: aparece un botón **"Instalar app"** en la barra de navegación cuando el navegador determina que el sitio cumple los requisitos (visitá el sitio, esperá unos segundos, el botón se activa solo).
- En **iPhone (Safari)**: Apple no permite ese botón automático. En su lugar aparece un botón **"Instalar en iPhone"** que abre instrucciones paso a paso (Compartir → Agregar a pantalla de inicio).
- Si el botón de instalar no aparece nunca en Android: revisá que el sitio esté servido por **HTTPS** (Netlify y Firebase Hosting ya lo hacen solos) y que no lo hayas abierto ya como app instalada antes (revisá si ya está en tu pantalla de inicio).

---

## Deploy

**Opción rápida — Netlify:**
1. Entrá a [app.netlify.com/drop](https://app.netlify.com/drop).
2. Arrastrá la carpeta completa del proyecto.
3. Para actualizaciones posteriores: dashboard del sitio → pestaña "Deploys" → volver a arrastrar la carpeta (mantiene el mismo link).

**Opción — Firebase Hosting:**
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # elegí "usar carpeta actual" como public dir
firebase deploy
```

---

## Troubleshooting

- **El sitio "se rompe" en silencio (botones que no responden, nada carga):**
  seguramente un archivo está importando desde `js/firebase.js` o `js/catalogo.js`
  una función que ese módulo no exporta. Revisá la consola del navegador (F12) —
  un `SyntaxError` en un `import` frena TODO ese bloque de script sin avisar visualmente.
- **No aparece el botón de instalar la app:** el registro del service worker
  está en un script separado precisamente para que esto no dependa de Firebase.
  Si aun así no aparece en Android, confirmá que estás en HTTPS y que el sitio
  no esté ya instalado.
- **El carrito no manda bien los precios:** los precios del carrito se leen la
  primera vez que carga cada página. Si cambiaste un precio en el admin,
  pedile al visitante que recargue la página antes de armar el pedido.
- **El panel admin no guarda cambios:** revisá que las reglas de Firestore (paso 3)
  tengan el email correcto, y que iniciaste sesión con ese mismo email.
- **No podés entrar al panel:** confirmá que el usuario existe en Authentication →
  Users, y que `ADMIN_EMAIL` en `js/firebase.js` es exactamente ese email.

---

## Estructura del proyecto

```
velt/
├── index.html              # home: hero + catálogo completo agrupado por categoría
├── webs.html                 # categoría: Landing Page, Sitio Institucional, Tienda Online
├── marketing.html              # categoría: Redes Sociales, Ads, SEO
├── landing-page.html             # página profunda del producto "Landing Page"
├── crm.html                        # producto: CRM a Medida
├── apps.html                         # producto: Apps Móviles y Web
├── sistemas.html                       # producto: Sistemas a Medida
├── login.html                           # login del panel admin
├── admin.html                             # panel admin (editar precios/productos)
├── manifest.json                           # metadata PWA
├── service-worker.js                        # cache offline + actualización automática
├── css/
│   └── styles.css                            # único archivo de estilos de todo el sitio
├── js/
│   ├── firebase.js                            # única fuente de verdad de Firebase
│   ├── catalogo.js                             # catálogo de productos + render público
│   ├── carrito.js                               # lógica del carrito + drawer + WhatsApp
│   ├── pwa-install.js                            # botón de instalar / instrucciones iOS
│   ├── admin.js                                   # lógica del panel admin
│   ├── nav.js                                      # navbar / menú mobile
│   ├── terminal.js                                  # animación del terminal del hero
│   └── utils/
│       ├── dom.js
│       ├── format.js                                  # precios ARS + links de WhatsApp
│       ├── toast.js
│       └── storage.js                                   # wrapper de localStorage (carrito)
└── img/
    ├── icon-192.png, icon-512.png
    ├── icon-192-maskable.png, icon-512-maskable.png
    ├── apple-touch-icon.png, favicon-32.png
```
