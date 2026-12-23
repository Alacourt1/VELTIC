# Veltic, la web

La web de Veltic (veltic.netlify.app). Es HTML, CSS y JavaScript sin librerías, con Firebase para el panel. Todo lo que se publica está en la carpeta `velt`.

## Cambiar precios, textos y fotos

Se hace desde el panel, sin tocar código: `veltic.netlify.app/login.html`, con el usuario de siempre. Desde ahí se editan los planes, los precios y la parte "Quién soy" (foto y texto). Los cambios se ven al instante.

## Páginas

- `index.html`: portada, trabajos, precios y "Quién soy".
- `webs.html`: los tres planes de webs.
- `sistemas.html`, `crm.html`, `apps.html`, `marketing.html`: los otros servicios.
- `login.html` y `admin.html`: el panel.
- `landing-page.html`: solo lleva a `webs.html`, para que no se rompan los enlaces viejos.

## Si se cambia un archivo a mano

Subí en uno el número de `VERSION` en `velt/service-worker.js`, así los celulares que ya entraron toman lo nuevo.

## Publicación

Netlify publica solo cada vez que se sube un cambio a la rama principal. La configuración está en `netlify.toml`.

Si algo sale mal, en Netlify se puede volver a la versión anterior desde "Deploys".
