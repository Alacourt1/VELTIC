// Achica una foto en el navegador antes de guardarla (máximo 1200 px y ~420 KB).
const LADO = 1200;
const TOPE = 560000; // largo del texto base64; el documento admite 1 MB

export async function achicarFoto(archivo) {
  const mapa = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  let lado = LADO;
  for (;;) {
    const k = Math.min(1, lado / Math.max(mapa.width, mapa.height));
    const c = document.createElement('canvas');
    c.width = Math.round(mapa.width * k);
    c.height = Math.round(mapa.height * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(mapa, 0, 0, c.width, c.height);
    for (const calidad of [0.86, 0.78, 0.68]) {
      let url = c.toDataURL('image/webp', calidad);
      if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', calidad);
      if (url.length <= TOPE) { mapa.close?.(); return url; }
    }
    lado = Math.round(lado * 0.8);
    if (lado < 400) throw new Error('La foto no se pudo achicar lo suficiente');
  }
}
