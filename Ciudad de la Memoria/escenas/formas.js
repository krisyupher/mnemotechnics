// Ciudad de la Memoria · Materiales y formas básicas (cajas, arcos, muros, discos).
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Materiales y formas ─────────────────────────
const cacheMat = new Map();
function mat(color, op = {}) {
  if (typeof color !== 'string') return color;
  const clave = color + '|' + JSON.stringify(op);
  if (!cacheMat.has(clave)) {
    let m;
    if (op.metal) m = new THREE.MeshPhongMaterial({ color, shininess: 90, specular: new THREE.Color('#9a9a9a') });
    else m = new THREE.MeshStandardMaterial({ color, roughness: op.rugosidad ?? 0.85, metalness: 0 });
    if (op.brillo) { m.emissive = new THREE.Color(color); m.emissiveIntensity = op.brillo; }
    if (op.opacidad != null) { m.transparent = true; m.opacity = op.opacidad; m.depthWrite = false; }
    if (op.doble) m.side = THREE.DoubleSide;
    cacheMat.set(clave, m);
  }
  return cacheMat.get(clave);
}
const VIDRIO = mat('#bfe3f2', { opacidad: 0.3, doble: true, rugosidad: 0.1 });
function matPieza(color, tipo) {
  if (tipo === 'metal') return mat(color, { metal: true });
  if (tipo === 'brillante') return mat(color, { brillo: 0.6 });
  if (tipo === 'vidrio') return mat(color, { opacidad: 0.55, rugosidad: 0.1 });
  return mat(color, { rugosidad: 0.7 });
}
function caja(x0, x1, y0, y1, z0, z1, material, colisiona) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat(material));
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  escena.add(m);
  if (colisiona) colisiones.push({ tipo: 'caja', x0, x1, y0, y1, z0, z1 });
  return m;
}
function arco(cx, cz, r, a0, a1, y0, y1, material, colisiona = true, grosor = 0.3, alto) {
  const span = a1 - a0;
  if (span <= 1e-4 || y1 - y0 <= 0.01) return null;
  const segmentos = Math.max(6, Math.ceil(span * r / 0.6));
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, segmentos, 1, true, -a1, span), mat(material));
  m.position.set(cx, (y0 + y1) / 2, cz); escena.add(m);
  if (colisiona) colisiones.push({ tipo: 'arco', cx, cz, r, g: grosor, a0, a1, y0, y1: alto ?? y1, completo: span >= TAU - 1e-6 });
  return m;
}
// Arco con una puerta recortada en el ángulo «p».
function arcoConPuerta(cx, cz, r, a0, a1, y0, y1, material, p) {
  const da = PUERTA / r;
  arco(cx, cz, r, a0, p - da, y0, y1, material);
  arco(cx, cz, r, p + da, a1, y0, y1, material);
  arco(cx, cz, r, p - da, p + da, y0 + ALTO_PUERTA, y1, material);
}
function muroRadial(e, a, r0, r1, y0, y1, color, grosor = 0.25) {
  const p0 = pol(e, a, r0), p1 = pol(e, a, r1);
  const m = new THREE.Mesh(new THREE.BoxGeometry(grosor, y1 - y0, r1 - r0), mat(color));
  m.position.set((p0.x + p1.x) / 2, (y0 + y1) / 2, (p0.z + p1.z) / 2); m.rotation.y = -a; escena.add(m);
  colisiones.push({ tipo: 'seg', ax: p0.x, az: p0.z, bx: p1.x, bz: p1.z, g: grosor, y0, y1 });
}
function disco(cx, y, cz, r0, r1, material) {
  const geo = r0 > 0 ? new THREE.RingGeometry(r0, r1, 180, 1) : new THREE.CircleGeometry(r1, 180);
  const m = new THREE.Mesh(geo, mat(material)); m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); escena.add(m);
  return m;
}
function malla(geo, material, x, y, z, padre = escena) { const m = new THREE.Mesh(geo, mat(material)); m.position.set(x, y, z); padre.add(m); return m; }
