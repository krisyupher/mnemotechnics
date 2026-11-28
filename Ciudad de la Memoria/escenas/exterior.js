// Ciudad de la Memoria · Exterior: átomo, jardín y esculturas químicas.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Exterior: átomo, jardín y esculturas químicas ─────────────────────────
function construirAtomo(e) {
  const g = new THREE.Group(); g.position.set(e.bx, e.n * H + 16, e.bz); escena.add(g);
  const nucleo = new THREE.Group(); g.add(nucleo);
  const rnd = azar(7);
  for (let i = 0; i < 14; i++) {
    const v = new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(1.3 * Math.cbrt(rnd()));
    malla(new THREE.SphereGeometry(1.05, 24, 16), mat(i % 2 ? '#e5533d' : '#d7dbe2', { brillo: 0.15 }), v.x, v.y, v.z, nucleo);
  }
  const radio = Math.min(14, e.R[0] * 0.75);
  const electrones = [];
  for (let i = 0; i < 3; i++) {
    const orbita = new THREE.Group(); orbita.rotation.order = 'YXZ'; orbita.rotation.y = i * TAU / 3; orbita.rotation.x = 1.15; g.add(orbita);
    malla(new THREE.TorusGeometry(radio, 0.16, 10, 160), mat('#7df9ff', { brillo: 0.9 }), 0, 0, 0, orbita);
    const el = malla(new THREE.SphereGeometry(0.85, 20, 14), mat('#fff27a', { brillo: 1 }), radio, 0, 0, orbita);
    electrones.push({ el, fase: i * 2.1, vel: 0.9 + i * 0.22 });
  }
  animaciones.push(t => {
    g.rotation.y = t * 0.08; nucleo.rotation.x = t * 0.3; nucleo.rotation.y = t * 0.2;
    for (const k of electrones) { const a = t * k.vel + k.fase; k.el.position.set(Math.cos(a) * radio, Math.sin(a) * radio, 0); }
  });
}

function construirJardin(e) {
  const Rx = e.Rext, rnd = azar(1000 + e.i);
  const frente = (a, r) => pol(e, a, r).z > CALLE_Z - 3;            // demasiado cerca de la calle
  const cercaTorre = (a, r) => r < Rx + 15 && [0, 1, 2, 3].some(j => { const d = Math.abs(((a - j * Math.PI / 2) + 3 * Math.PI) % TAU - Math.PI); return d * r < (j === 0 ? 18 : 10); });
  // Camino alrededor del edificio y caminos hasta las torres de los lados
  disco(e.bx, 0.015, e.bz, Rx + 2, Rx + 5.5, '#d9c9a3');
  // Flores (una sola malla con muchas copias)
  const flores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 520);
  const tallos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), mat('#4f8a3a'), 520);
  const colores = ['#ff6b8b', '#ffd23f', '#b57cff', '#ff8a3d', '#ffffff', '#5ad1ff'].map(c => new THREE.Color(c));
  const m4 = new THREE.Matrix4(); let nf = 0;
  for (let i = 0; i < 2000 && nf < 520; i++) {
    const a = rnd() * TAU, r = Rx + 6 + rnd() * 2.2;
    if (cercaTorre(a, r) || frente(a, r)) continue;
    const p = pol(e, a, r);
    m4.makeTranslation(p.x, 0.42, p.z); flores.setMatrixAt(nf, m4); flores.setColorAt(nf, colores[nf % colores.length]);
    m4.makeTranslation(p.x, 0.2, p.z); tallos.setMatrixAt(nf, m4); nf++;
  }
  flores.count = tallos.count = nf; escena.add(flores); escena.add(tallos);
  // Seto con aberturas en las torres
  const rs = Rx + 13, abierto = [0.42, 0.28, 0.28, 0.28];
  for (let j = 0; j < 4; j++) {
    const a0 = j * Math.PI / 2 + abierto[j], a1 = (j + 1) * Math.PI / 2 - abierto[(j + 1) % 4];
    const tramos = 12, paso = (a1 - a0) / tramos;
    for (let s = 0; s < tramos; s++) {
      const am = a0 + (s + 0.5) * paso;
      if (frente(am, rs)) continue;
      arco(e.bx, e.bz, rs, a0 + s * paso, a0 + (s + 1) * paso - 0.004, 0, 1.2, mat('#5a9e4b', { doble: true }), true, 0.9);
    }
  }
  // Árboles
  for (let i = 0, puestos = 0; i < 400 && puestos < 46; i++) {
    const a = rnd() * TAU, r = Rx + 17 + rnd() * 30, p = pol(e, a, r);
    if (frente(a, r) || edificios.some(o => o !== e && Math.hypot(o.bx - p.x, o.bz - p.z) < o.Rext + 20)) continue;
    arbol(p.x, p.z, rnd); puestos++;
  }
  // Bancas
  for (let j = 0; j < 8; j++) {
    const a = j * Math.PI / 4 + Math.PI / 8, r = Rx + 10.6;
    if (frente(a, r)) continue;
    const p = pol(e, a, r), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = haciaCentro(a); escena.add(g);
    malla(new THREE.BoxGeometry(2.2, 0.1, 0.6), '#8a5a35', 0, 0.48, 0, g);
    malla(new THREE.BoxGeometry(2.2, 0.5, 0.08), '#8a5a35', 0, 0.8, -0.28, g);
    for (const s of [-0.95, 0.95]) malla(new THREE.BoxGeometry(0.08, 0.45, 0.55), '#3b3f45', s, 0.22, 0, g);
    colisiones.push({ tipo: 'punto', x: p.x, z: p.z, r: 0.9, y0: 0, y1: 1 });
  }
  // Esculturas químicas en las diagonales
  const sitio = a => pol(e, a, Rx + 9.6);
  erlenmeyer(sitio(Math.PI / 4), '#5ad14a');
  matrazRedondo(sitio(3 * Math.PI / 4), '#b57cff');
  moleculaAgua(sitio(5 * Math.PI / 4));
  benceno(sitio(7 * Math.PI / 4));
  // Objetos sueltos para golpear: átomos en el camino y matraces pequeños
  const libres = [];
  for (let j = 0; j < 4; j++) for (const d of [0.35, -0.35]) libres.push(j * Math.PI / 2 + Math.PI / 4 + d);
  libres.forEach((a, i) => { const p = pol(e, a, Rx + 3.7); crearObjeto(p.x, 0, p.z, i % 3 === 2 ? 'matraz' : 'atomo', i); });
  for (let i = 0; i < 3; i++) { const p = pol(e, i * TAU / 3 + 0.4, 5); crearObjeto(p.x, 0, p.z, 'atomo', i + 20); }
  // Pilas de cajas de reactivos que se caen al golpearlas: una en el camino del jardín y otra en el piso 1
  for (const [a, r, n] of [[Math.PI / 4, Rx + 3.7, 3], [2.6, 6.5, 2]]) {
    const p = pol(e, a, r);
    for (let k = 0; k < n; k++) crearObjeto(p.x, k * 0.6, p.z, 'caja', k);
  }
  { const p = pol(e, 1.2, 3); crearObjeto(p.x, 0, p.z, 'matraz', 31); }
}
function arbol(x, z, rnd) {
  const alto = 3 + rnd() * 2.5, pino = rnd() < 0.4;
  malla(new THREE.CylinderGeometry(0.22, 0.3, alto, 8), '#6b4a2f', x, alto / 2, z);
  if (pino) {
    for (let k = 0; k < 3; k++) malla(new THREE.ConeGeometry(2.1 - k * 0.5, 2.4, 10), '#2f6b3a', x, alto + k * 1.2 - 0.2, z);
  } else {
    const verde = ['#4f9a43', '#5fae4b', '#3f8a3d'][Math.floor(rnd() * 3)];
    malla(new THREE.SphereGeometry(1.9, 14, 10), verde, x, alto + 1.2, z);
    malla(new THREE.SphereGeometry(1.4, 12, 9), verde, x + 0.9, alto + 0.6, z + 0.5);
  }
  colisiones.push({ tipo: 'punto', x, z, r: 0.4, y0: 0, y1: alto });
}
function zocalo(p, titulo) {
  malla(new THREE.CylinderGeometry(2.1, 2.3, 0.6, 32), '#d8d2c4', p.x, 0.3, p.z);
  colisiones.push({ tipo: 'punto', x: p.x, z: p.z, r: 2.25, y0: 0, y1: 6 });
  const s = etiquetaFlotante([{ t: titulo, tam: 64 }], 3, 0.5, p.x, 0.95, p.z); s.position.y = 1.0;
}
function burbujas(x, y0, z, r, alto, color) {
  const bs = [];
  for (let i = 0; i < 10; i++) bs.push(malla(new THREE.SphereGeometry(0.09 + (i % 3) * 0.04, 8, 6), mat(color, { brillo: 0.8 }), x, y0, z));
  animaciones.push(t => bs.forEach((b, i) => { const f = (t * 0.35 + i / bs.length) % 1, a = i * 2.3; b.position.set(x + Math.cos(a) * r * (1 - f * 0.6), y0 + f * alto, z + Math.sin(a) * r * (1 - f * 0.6)); }));
}
function erlenmeyer(p, color) {
  zocalo(p, 'Matraz Erlenmeyer');
  malla(new THREE.CylinderGeometry(0.55, 2.0, 3.2, 40, 1, true), VIDRIO, p.x, 0.6 + 1.6, p.z);
  malla(new THREE.CylinderGeometry(0.5, 0.5, 1.8, 30, 1, true), VIDRIO, p.x, 0.6 + 4.1, p.z);
  malla(new THREE.TorusGeometry(0.55, 0.07, 8, 30), mat('#e6f2f7'), p.x, 0.6 + 5.0, p.z).rotation.x = Math.PI / 2;
  malla(new THREE.CylinderGeometry(1.25, 1.95, 1.45, 40), mat(color, { opacidad: 0.75, brillo: 0.35 }), p.x, 0.6 + 0.75, p.z);
  burbujas(p.x, 1.4, p.z, 0.8, 3.6, color);
}
function matrazRedondo(p, color) {
  zocalo(p, 'Matraz de fondo redondo');
  malla(new THREE.SphereGeometry(1.8, 32, 24), VIDRIO, p.x, 0.6 + 1.8, p.z);
  malla(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 28, 1, true), VIDRIO, p.x, 0.6 + 4.2, p.z);
  const liq = malla(new THREE.SphereGeometry(1.62, 32, 20, 0, TAU, Math.PI / 2, Math.PI / 2), mat(color, { opacidad: 0.75, brillo: 0.35, doble: true }), p.x, 0.6 + 1.8, p.z);
  liq.scale.y = 0.95;
  burbujas(p.x, 1.2, p.z, 0.7, 4.2, color);
}
function moleculaAgua(p) {
  zocalo(p, 'Molécula de agua · H₂O');
  const g = new THREE.Group(); g.position.set(p.x, 3.4, p.z); escena.add(g);
  malla(new THREE.SphereGeometry(1.0, 28, 20), '#e5533d', 0, 0, 0, g);
  const ang = 104.5 * Math.PI / 180;
  for (const s of [-1, 1]) {
    const dx = Math.sin(ang / 2) * s, dy = -Math.cos(ang / 2);
    malla(new THREE.SphereGeometry(0.65, 24, 16), '#f2f2f2', dx * 1.9, dy * 1.9, 0, g);
    const enlace = malla(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 12), '#bfc3c9', dx * 1.0, dy * 1.0, 0, g);
    enlace.rotation.z = Math.atan2(-dx, dy) + Math.PI;
  }
  malla(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 10), '#9aa0a8', p.x, 1.9, p.z);
  animaciones.push(t => { g.rotation.y = t * 0.5; g.position.y = 3.4 + Math.sin(t * 1.2) * 0.15; });
}
function benceno(p) {
  zocalo(p, 'Benceno · C₆H₆');
  const g = new THREE.Group(); g.position.set(p.x, 3.4, p.z); escena.add(g);
  const pts = [];
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; pts.push([Math.cos(a), Math.sin(a)]); }
  pts.forEach(([cx, cy], i) => {
    malla(new THREE.SphereGeometry(0.42, 20, 14), '#3c3f46', cx * 1.4, cy * 1.4, 0, g);
    malla(new THREE.SphereGeometry(0.28, 16, 12), '#f2f2f2', cx * 2.45, cy * 2.45, 0, g);
    const [nx, ny] = pts[(i + 1) % 6];
    const b = malla(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 10), i % 2 ? '#bfc3c9' : '#ffd23f', (cx + nx) * 0.7, (cy + ny) * 0.7, 0, g);
    b.rotation.z = Math.atan2(ny - cy, nx - cx) - Math.PI / 2;
    const h = malla(new THREE.CylinderGeometry(0.07, 0.07, 0.75, 8), '#bfc3c9', cx * 1.92, cy * 1.92, 0, g);
    h.rotation.z = Math.atan2(cy, cx) - Math.PI / 2;
  });
  malla(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 10), '#9aa0a8', p.x, 1.9, p.z);
  animaciones.push(t => { g.rotation.y = t * 0.4; });
}
