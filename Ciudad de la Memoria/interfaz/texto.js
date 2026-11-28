// Ciudad de la Memoria · Letreros, etiquetas y texto pintado.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Texto ─────────────────────────
function rectRedondo(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function partirLineas(c, texto, ancho) {
  const palabras = String(texto).split(/\s+/), lineas = []; let actual = '';
  for (const p of palabras) {
    const prueba = actual ? actual + ' ' + p : p;
    if (c.measureText(prueba).width > ancho && actual) { lineas.push(actual); actual = p; } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}
function lienzoTexto(lineas, ancho, alto, { fondo = 'rgba(20,24,32,.85)', radio = 24, borde = null } = {}) {
  const lz = document.createElement('canvas'); lz.width = ancho; lz.height = alto;
  const c = lz.getContext('2d');
  if (fondo) { c.fillStyle = fondo; rectRedondo(c, 0, 0, ancho, alto, radio); c.fill(); }
  if (borde) { c.lineWidth = Math.max(6, ancho / 90); c.strokeStyle = borde; rectRedondo(c, c.lineWidth / 2, c.lineWidth / 2, ancho - c.lineWidth, alto - c.lineWidth, radio); c.stroke(); }
  c.textAlign = 'center'; c.textBaseline = 'top';
  const filas = [];
  for (const l of lineas) {
    let tam = l.tam;
    const fuente = t => `${l.peso || 'bold'} ${t}px system-ui, "Segoe UI", sans-serif`;
    c.font = fuente(tam);
    if (l.envolver) {
      for (const s of partirLineas(c, l.t, ancho * 0.86)) filas.push({ t: s, tam, color: l.color, f: fuente(tam) });
    } else {
      while (c.measureText(l.t).width > ancho * 0.9 && tam > 10) { tam -= 2; c.font = fuente(tam); }
      filas.push({ t: l.t, tam, color: l.color, f: fuente(tam) });
    }
  }
  const total = filas.reduce((s, f) => s + f.tam * 1.2, 0);
  let y = (alto - total) / 2;
  for (const f of filas) { c.font = f.f; c.fillStyle = f.color || '#ffffff'; c.fillText(f.t, ancho / 2, y + f.tam * 0.1); y += f.tam * 1.2; }
  const tex = new THREE.CanvasTexture(lz); tex.anisotropy = maxAniso; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function planoTexto(lineas, w, h, op = {}) {
  const px = op.px || 150;
  const tex = lienzoTexto(lineas, Math.min(2048, Math.round(w * px)), Math.min(2048, Math.round(h * px)), op);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
}
function letrero(lineas, w, h, x, y, z, rotY, op = {}) {
  const m = planoTexto(lineas, w, h, op);
  m.position.set(x, y, z); m.rotation.y = rotY; escena.add(m);
  return m;
}
function etiquetaFlotante(lineas, w, h, x, y, z) {
  const tex = lienzoTexto(lineas, Math.round(w * 200), Math.round(h * 200), { fondo: 'rgba(20,24,32,.72)' });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(w, h, 1); s.position.set(x, y, z); escena.add(s);
  return s;
}
function textoSobre(color) {
  const c = new THREE.Color(color);
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 0.6 ? '#1b1f29' : '#ffffff';
}
