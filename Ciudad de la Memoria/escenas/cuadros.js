// Ciudad de la Memoria · Imágenes y cuadros de las paredes.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Imágenes y cuadros ─────────────────────────
function imagenDe(o, avisar) {
  const v = o && o.imagen;
  if (!v) return (o && o.imagenWeb) || null;
  const guardadas = window.IMAGENES_CIUDAD || {};
  if (guardadas[v]) return guardadas[v];
  if (/^[\w-]+$/.test(v)) {
    if (avisar) avisos.push(`No encuentro la imagen «${v}» en imagenes/ (se agrega con herramientas/agregar-imagen.ps1 y se nombra en datos/indice.js).`);
    return o.imagenWeb || null;
  }
  return v;
}
function puedeTextura(url) {
  if (!url) return false;
  if (url.startsWith('data:')) return true;
  return location.protocol.startsWith('http') && !/^[a-z]+:/i.test(url);
}
function cuadro(x, y, z, rot, w, h, lineas, fondo, imagen, colorMarco) {
  const nx = Math.sin(rot) * 0.03, nz = Math.cos(rot) * 0.03;
  const marco = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.06), mat(colorMarco || COLOR.marco));
  marco.position.set(x - nx, y, z - nz); marco.rotation.y = rot; escena.add(marco);
  const tela = letrero(lineas, w, h, x + nx * 0.3, y, z + nz * 0.3, rot, { fondo, radio: 4, px: 220 });
  if (puedeTextura(imagen)) {
    new THREE.TextureLoader().load(imagen, tex => { tex.anisotropy = maxAniso; tex.colorSpace = THREE.SRGBColorSpace; tela.material.map = tex; tela.material.needsUpdate = true; },
      undefined, () => avisos.push(`No se pudo cargar una imagen (${String(imagen).slice(0, 40)}…)`));
  }
}
