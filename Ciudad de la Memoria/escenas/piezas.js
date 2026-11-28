// Ciudad de la Memoria · Piezas con que se arman las escenas de los pedestales.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Piezas para construir escenas desde los datos ─────────────────────────
function sobreBase(m, alto) { const g = new THREE.Group(); m.position.y = alto / 2; g.add(m); return g; }
function parte(grupo, geo, material, x, y, z) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); grupo.add(m); return m; }
const PIEZAS = {
  cubo(p, c) { const [a, b, d] = p.tam || [0.5, 0.5, 0.5]; return sobreBase(new THREE.Mesh(new THREE.BoxGeometry(a, b, d), matPieza(c, p.material)), b); },
  esfera(p, c) { const r = p.radio ?? 0.3; return sobreBase(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), matPieza(c, p.material)), 2 * r); },
  cilindro(p, c) { const r = p.radio ?? 0.2, h = p.alto ?? 0.5; return sobreBase(new THREE.Mesh(new THREE.CylinderGeometry(p.radioArriba ?? r, r, h, 28), matPieza(c, p.material)), h); },
  cono(p, c) { const r = p.radio ?? 0.25, h = p.alto ?? 0.6; return sobreBase(new THREE.Mesh(new THREE.ConeGeometry(r, h, 28), matPieza(c, p.material)), h); },
  toro(p, c) { const r = p.radio ?? 0.3, g = p.grosor ?? 0.08; return sobreBase(new THREE.Mesh(new THREE.TorusGeometry(r, g, 14, 36), matPieza(c, p.material)), 2 * (r + g)); },
  fuente(p, c) {
    const g = new THREE.Group(), piedra = matPieza(p.colorPiedra || '#c9ced3'), agua = mat(c, { opacidad: 0.8, brillo: 0.25, rugosidad: 0.15 });
    parte(g, new THREE.CylinderGeometry(0.6, 0.55, 0.28, 32), piedra, 0, 0.14, 0);
    parte(g, new THREE.CylinderGeometry(0.53, 0.53, 0.04, 32), agua, 0, 0.27, 0);
    parte(g, new THREE.CylinderGeometry(0.09, 0.12, 0.72, 16), piedra, 0, 0.64, 0);
    parte(g, new THREE.CylinderGeometry(0.3, 0.12, 0.14, 24), piedra, 0, 1.03, 0);
    parte(g, new THREE.CylinderGeometry(0.27, 0.27, 0.03, 24), agua, 0, 1.1, 0);
    parte(g, new THREE.CylinderGeometry(0.02, 0.045, 0.34, 10), agua, 0, 1.27, 0);
    const gotas = [];
    for (let i = 0; i < 14; i++) gotas.push(parte(g, new THREE.SphereGeometry(0.035, 8, 6), agua, 0, 0, 0));
    animaciones.push(t => gotas.forEach((m, i) => {
      const f = (t * 0.6 + i / gotas.length) % 1, a = i * 2.4, r = 0.06 + f * 0.44;
      m.position.set(Math.cos(a) * r, 1.42 + 0.3 * f - 1.45 * f * f, Math.sin(a) * r);
    }));
    return g;
  },
  personaje(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal');
    parte(g, new THREE.BoxGeometry(0.62, 0.1, 0.46), m, 0, 0.05, 0);
    parte(g, new THREE.CylinderGeometry(0.07, 0.06, 0.56, 12), m, -0.09, 0.38, 0);
    parte(g, new THREE.CylinderGeometry(0.07, 0.06, 0.56, 12), m, 0.09, 0.38, 0);
    parte(g, new THREE.CylinderGeometry(0.17, 0.13, 0.52, 16), m, 0, 0.92, 0);
    parte(g, new THREE.SphereGeometry(0.17, 16, 10), m, 0, 1.15, 0).scale.set(1, 0.45, 0.8);
    parte(g, new THREE.CylinderGeometry(0.05, 0.045, 0.46, 10), m, -0.22, 0.92, 0).rotation.z = 0.12;
    const hombro = new THREE.Group(); hombro.position.set(0.2, 1.13, 0); hombro.rotation.z = 2.6; g.add(hombro);
    parte(hombro, new THREE.CylinderGeometry(0.05, 0.045, 0.46, 10), m, 0, -0.23, 0);
    parte(g, new THREE.SphereGeometry(0.075, 14, 10), matPieza(c, 'brillante'), 0.44, 1.55, 0);
    parte(g, new THREE.CylinderGeometry(0.05, 0.06, 0.08, 10), m, 0, 1.22, 0);
    parte(g, new THREE.SphereGeometry(0.13, 20, 14), m, 0, 1.35, 0);
    return g;
  },
  koala(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), claro = matPieza(p.colorClaro || '#e4e1da', p.material), oscuro = mat('#262626', { rugosidad: 0.4 });
    parte(g, new THREE.SphereGeometry(0.33, 24, 16), m, 0, 0.38, 0).scale.set(1, 1.15, 0.9);
    parte(g, new THREE.SphereGeometry(0.24, 20, 14), claro, 0, 0.36, 0.17).scale.set(0.9, 1, 0.5);
    parte(g, new THREE.SphereGeometry(0.26, 24, 16), m, 0, 0.9, 0.04);
    for (const s of [-1, 1]) {
      parte(g, new THREE.SphereGeometry(0.13, 16, 12), m, s * 0.25, 1.08, 0).scale.set(1, 1, 0.45);
      parte(g, new THREE.SphereGeometry(0.08, 12, 10), claro, s * 0.25, 1.08, 0.04).scale.set(1, 1, 0.4);
      parte(g, new THREE.SphereGeometry(0.032, 10, 8), oscuro, s * 0.09, 0.96, 0.24);
      parte(g, new THREE.SphereGeometry(0.1, 12, 10), m, s * 0.25, 0.47, 0.19).scale.set(1, 1.4, 1);
      parte(g, new THREE.SphereGeometry(0.1, 12, 10), m, s * 0.17, 0.08, 0.2);
    }
    parte(g, new THREE.SphereGeometry(0.075, 14, 10), oscuro, 0, 0.87, 0.28).scale.set(0.85, 1.2, 0.7);
    return g;
  },
  monedas(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal'), n = p.cantidad ?? 14, R = p.radio ?? 0.52;
    const geo = new THREE.CylinderGeometry(0.085, 0.085, 0.022, 20);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, pila = i % 4 === 0 ? 3 : 1;
      for (let j = 0; j < pila; j++) {
        const mo = parte(g, geo, m, Math.cos(a) * R, 0.011 + j * 0.024, Math.sin(a) * R);
        if (pila === 1 && i % 2) { mo.rotation.x = 0.5; mo.position.y = 0.045; }
      }
    }
    return g;
  },
  llama(p, c) {
    const g = new THREE.Group(), lenguas = [];
    [[0, 0.55, 0.22], [0.12, 0.38, 0.14], [-0.11, 0.42, 0.13]].forEach(([x, h, r], i) => {
      lenguas.push(parte(g, new THREE.ConeGeometry(r, h, 16), mat(i ? (p.color2 || '#ffd23f') : c, { brillo: 0.9 }), x, h / 2, 0));
    });
    animaciones.push(t => lenguas.forEach((m, i) => { m.scale.y = 1 + 0.15 * Math.sin(t * 9 + i * 2); }));
    return g;
  },
  cristal(p, c) {
    const g = new THREE.Group();
    const m = parte(g, new THREE.OctahedronGeometry(0.35, 0), mat(c, { opacidad: 0.7, brillo: 0.35, rugosidad: 0.1 }), 0, 0.6, 0);
    m.scale.set(1, 1.6, 1);
    animaciones.push(t => { m.rotation.y = t * 0.6; });
    return g;
  },

  // ── Personas y animales (miran hacia +z) ──
  figura(p, c) {
    const g = new THREE.Group(), metal = p.material === 'metal';
    const ropa = matPieza(c, p.material), piel = matPieza(p.piel || (metal ? c : '#e0b48f'), metal ? 'metal' : undefined);
    if (p.sinPiernas) {
      const r = parte(g, new THREE.ConeGeometry(0.2, 0.55, 18), mat(c, { opacidad: 0.6, brillo: 0.3 }), 0, 0.3, 0); r.rotation.x = Math.PI;
      const giro = parte(g, new THREE.TorusGeometry(0.14, 0.02, 6, 24), mat('#ffffff', { opacidad: 0.7 }), 0, 0.25, 0); giro.rotation.x = Math.PI / 2;
      animaciones.push(t => { giro.rotation.z = t * 4; giro.position.y = 0.2 + 0.1 * Math.sin(t * 3); });
    } else {
      const pierna = matPieza(p.pantalon || c, p.material);
      for (const s of [-1, 1]) parte(g, new THREE.CylinderGeometry(0.055, 0.05, 0.5, 10), pierna, s * 0.08, 0.25, 0);
    }
    if (p.falda) parte(g, new THREE.CylinderGeometry(0.13, 0.28, 0.48, 18), ropa, 0, 0.45, 0);
    parte(g, new THREE.CylinderGeometry(0.16, 0.13, 0.45, 14), ropa, 0, 0.72, 0);
    parte(g, new THREE.SphereGeometry(0.12, 16, 12), piel, 0, 1.06, 0);
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.018, 6, 5), mat('#1b1b1b'), s * 0.045, 1.08, 0.11);
    if (p.cabello) parte(g, new THREE.SphereGeometry(0.128, 16, 10, 0, TAU, 0, Math.PI / 1.8), matPieza(p.cabello, p.material), 0, 1.07, -0.012);
    if (p.trenza) parte(g, new THREE.CylinderGeometry(0.03, 0.04, 0.5, 8), matPieza(p.cabello || '#1b1b1b'), 0, 0.82, -0.13);
    const brazos = p.brazos || 'abajo';
    for (const s of [-1, 1]) {
      const h = new THREE.Group(); h.position.set(s * 0.2, 0.92, 0); g.add(h);
      parte(h, new THREE.CylinderGeometry(0.045, 0.04, 0.42, 8), ropa, 0, -0.21, 0);
      parte(h, new THREE.SphereGeometry(0.05, 10, 8), piel, 0, -0.43, 0);
      if (brazos === 'arriba') h.rotation.z = s * 2.6;
      else if (brazos === 'adelante') h.rotation.x = -1.35;
      else if (brazos === 'jarra') h.rotation.z = s * 0.7;
      else h.rotation.z = s * 0.12;
    }
    if (p.pecho) parte(g, new THREE.SphereGeometry(0.05, 10, 8), mat(p.pecho, { brillo: 1 }), 0, 0.8, 0.15);
    if (p.capa) { const k = parte(g, new THREE.BoxGeometry(0.36, 0.62, 0.02), matPieza(p.capa), 0, 0.62, -0.16); k.rotation.x = 0.12; }
    if (p.sombrero) { parte(g, new THREE.CylinderGeometry(0.21, 0.21, 0.02, 20), matPieza(p.sombrero, p.material), 0, 1.16, 0); parte(g, new THREE.CylinderGeometry(0.1, 0.11, 0.12, 16), matPieza(p.sombrero, p.material), 0, 1.23, 0); }
    if (p.gorro) parte(g, new THREE.ConeGeometry(0.12, 0.3, 14), matPieza(p.gorro, 'metal'), 0, 1.3, 0);
    if (p.casco) parte(g, new THREE.SphereGeometry(0.145, 16, 8, 0, TAU, 0, Math.PI / 2), matPieza(p.casco), 0, 1.08, 0);
    if (p.cuernos) for (const s of [-1, 1]) parte(g, new THREE.ConeGeometry(0.03, 0.13, 8), matPieza(p.cuernos), s * 0.07, 1.2, 0.02).rotation.z = -s * 0.4;
    if (p.gema) parte(g, new THREE.OctahedronGeometry(0.03), mat(p.gema, { brillo: 0.9 }), 0, 1.12, 0.115);
    return g;
  },
  cuadrupedo(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), largo = p.largo ?? 1;
    parte(g, new THREE.SphereGeometry(0.22, 18, 12), m, 0, 0.62, 0).scale.set(1, 0.9, 1.8 * largo);
    for (const [x, z] of [[-0.12, 0.26], [0.12, 0.26], [-0.12, -0.26], [0.12, -0.26]]) parte(g, new THREE.CylinderGeometry(0.05, 0.04, 0.46, 8), m, x, 0.23, z * largo);
    const zc = 0.42 * largo, yc = p.cuello === 'largo' ? 1.05 : 0.88;
    if (p.cuello === 'largo') parte(g, new THREE.CylinderGeometry(0.07, 0.1, 0.4, 10), m, 0, 0.85, zc - 0.05).rotation.x = 0.5;
    parte(g, new THREE.SphereGeometry(0.14, 16, 12), m, 0, yc, zc + 0.04);
    parte(g, new THREE.SphereGeometry(0.08, 12, 10), matPieza(p.hocico || c, p.material), 0, yc - 0.04, zc + 0.17).scale.set(1, 0.85, 1.4);
    for (const s of [-1, 1]) {
      parte(g, new THREE.SphereGeometry(0.022, 8, 6), mat('#141414', { rugosidad: 0.3 }), s * 0.07, yc + 0.04, zc + 0.15);
      if (p.orejas === 'puntiagudas') parte(g, new THREE.ConeGeometry(0.045, 0.12, 8), m, s * 0.08, yc + 0.15, zc);
      else if (p.orejas === 'largas') parte(g, new THREE.CylinderGeometry(0.025, 0.03, 0.24, 8), m, s * 0.05, yc + 0.22, zc - 0.02);
      else parte(g, new THREE.SphereGeometry(0.05, 10, 8), m, s * 0.1, yc + 0.11, zc).scale.set(1, 1, 0.5);
      if (p.cuernos) parte(g, new THREE.ConeGeometry(0.035, 0.22, 8), matPieza(p.cuernos, p.material), s * 0.15, yc + 0.1, zc).rotation.z = -s * 1.1;
      if (p.alas) parte(g, new THREE.BoxGeometry(0.55, 0.02, 0.32), matPieza(p.alas, p.material), s * 0.36, 0.86, 0).rotation.z = s * 0.5;
    }
    if (p.crin) parte(g, new THREE.BoxGeometry(0.04, 0.12, 0.36), matPieza(p.crin), 0, 0.92, zc - 0.15).rotation.x = 0.6;
    if (p.collar) parte(g, new THREE.TorusGeometry(0.1, 0.022, 8, 20), matPieza(p.collar, 'metal'), 0, yc - 0.1, zc - 0.05).rotation.x = Math.PI / 2;
    const zt = -0.42 * largo;
    if (p.cola === 'corta') parte(g, new THREE.SphereGeometry(0.06, 10, 8), m, 0, 0.7, zt);
    else if (p.cola === 'gruesa') parte(g, new THREE.ConeGeometry(0.09, 0.45, 10), matPieza(p.colorCola || c, p.material), 0, 0.6, zt - 0.15).rotation.x = -2.0;
    else parte(g, new THREE.CylinderGeometry(0.015, 0.03, 0.5, 6), m, 0, 0.58, zt - 0.18).rotation.x = -2.3;
    return g;
  },
  ave(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.SphereGeometry(0.2, 16, 12), m, 0, 0.36, 0).scale.set(0.9, 1, 1.2);
    parte(g, new THREE.SphereGeometry(0.12, 14, 10), m, 0, 0.6, 0.14);
    parte(g, new THREE.ConeGeometry(0.035, 0.12, 8), mat(p.pico || '#f2a33a'), 0, 0.58, 0.3).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      parte(g, new THREE.SphereGeometry(0.022, 8, 6), mat('#141414'), s * 0.07, 0.63, 0.24);
      parte(g, new THREE.CylinderGeometry(0.012, 0.012, 0.18, 5), mat('#c98a2b'), s * 0.07, 0.09, 0);
      const ala = parte(g, new THREE.SphereGeometry(0.16, 12, 8), matPieza(p.alas || c, p.material), s * (p.alasAbiertas ? 0.32 : 0.17), 0.42, -0.02);
      ala.scale.set(p.alasAbiertas ? 1.1 : 0.25, p.alasAbiertas ? 0.18 : 0.8, 1.1);
    }
    if (p.cresta) for (let i = 0; i < 3; i++) parte(g, new THREE.SphereGeometry(0.035, 8, 6), mat(p.cresta), 0, 0.72 + (i === 1 ? 0.02 : 0), 0.08 + i * 0.05);
    parte(g, new THREE.BoxGeometry(0.14, 0.03, p.colaLarga ? 0.5 : 0.25), matPieza(p.colorCola || c, p.material), 0, 0.42, p.colaLarga ? -0.42 : -0.3).rotation.x = -0.5;
    return g;
  },
  serpiente(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    const curva = new THREE.CatmullRomCurve3([[0.42, 0.06, -0.05], [0.3, 0.06, 0.32], [-0.1, 0.06, 0.42], [-0.4, 0.06, 0.12], [-0.32, 0.06, -0.28], [0, 0.07, -0.36], [0.22, 0.1, -0.12], [0.12, 0.32, 0.02], [0.02, 0.58, 0.08], [0, 0.72, 0.2]].map(v => new THREE.Vector3(...v)));
    parte(g, new THREE.TubeGeometry(curva, 80, 0.06, 10, false), m, 0, 0, 0);
    parte(g, new THREE.SphereGeometry(0.085, 14, 10), m, 0, 0.74, 0.26).scale.set(1, 0.7, 1.4);
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.018, 6, 5), mat('#ffd23f', { brillo: 0.6 }), s * 0.05, 0.78, 0.31);
    if (p.capucha) parte(g, new THREE.SphereGeometry(0.18, 14, 10), m, 0, 0.62, 0.12).scale.set(1, 1.3, 0.22);
    if (p.color2) for (let i = 1; i < 14; i++) { const q = curva.getPoint(i / 14); parte(g, new THREE.SphereGeometry(0.035, 8, 6), mat(p.color2, { brillo: 0.9 }), q.x, q.y + 0.045, q.z); }
    return g;
  },
  lagarto(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.SphereGeometry(0.13, 14, 10), m, 0, 0.13, 0).scale.set(1, 0.6, 2.4);
    parte(g, new THREE.SphereGeometry(0.09, 12, 8), m, 0, 0.15, 0.36).scale.set(1, 0.7, 1.6);
    parte(g, new THREE.ConeGeometry(0.07, 0.55, 8), m, 0, 0.1, -0.55).rotation.x = -Math.PI / 2;
    for (const [x, z] of [[-1, 0.16], [1, 0.16], [-1, -0.16], [1, -0.16]]) parte(g, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), m, x * 0.15, 0.07, z).rotation.z = x * 1.1;
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.02, 6, 5), mat('#141414'), s * 0.06, 0.2, 0.45);
    if (p.cresta) for (let i = 0; i < 6; i++) parte(g, new THREE.ConeGeometry(0.02, 0.07, 5), mat(p.cresta), 0, 0.2, 0.25 - i * 0.09);
    return g;
  },
  canguro(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    const cuerpo = parte(g, new THREE.SphereGeometry(0.2, 16, 12), m, 0, 0.45, 0); cuerpo.scale.set(1, 1.5, 1); cuerpo.rotation.x = 0.25;
    parte(g, new THREE.SphereGeometry(0.15, 12, 10), matPieza(p.colorClaro || '#e9d2b0', p.material), 0, 0.42, 0.13).scale.set(0.8, 1, 0.5);
    parte(g, new THREE.SphereGeometry(0.11, 14, 10), m, 0, 0.86, 0.07);
    parte(g, new THREE.SphereGeometry(0.06, 10, 8), m, 0, 0.83, 0.17).scale.set(1, 0.8, 1.5);
    for (const s of [-1, 1]) {
      parte(g, new THREE.CylinderGeometry(0.02, 0.035, 0.18, 6), m, s * 0.06, 1.0, 0.02);
      parte(g, new THREE.BoxGeometry(0.08, 0.05, 0.3), m, s * 0.1, 0.03, 0.1);
      parte(g, new THREE.CylinderGeometry(0.03, 0.025, 0.2, 6), m, s * 0.15, 0.6, 0.12).rotation.x = -0.8;
      parte(g, new THREE.SphereGeometry(0.02, 6, 5), mat('#141414'), s * 0.05, 0.89, 0.16);
    }
    parte(g, new THREE.ConeGeometry(0.07, 0.6, 8), m, 0, 0.2, -0.32).rotation.x = -2.2;
    return g;
  },
  tortuga(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.SphereGeometry(0.3, 18, 10, 0, TAU, 0, Math.PI / 2), m, 0, 0.06, 0).scale.set(1, 0.6, 1.15);
    parte(g, new THREE.SphereGeometry(0.08, 10, 8), m, 0, 0.1, 0.38);
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) parte(g, new THREE.SphereGeometry(0.07, 8, 6), m, x * 0.22, 0.05, z * 0.2);
    return g;
  },
  rana(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.SphereGeometry(0.2, 16, 12), m, 0, 0.14, 0).scale.set(1.2, 0.7, 1);
    for (const s of [-1, 1]) {
      parte(g, new THREE.SphereGeometry(0.06, 10, 8), mat('#ffffff'), s * 0.1, 0.26, 0.1);
      parte(g, new THREE.SphereGeometry(0.03, 8, 6), mat('#141414'), s * 0.1, 0.27, 0.15);
      parte(g, new THREE.SphereGeometry(0.1, 10, 8), m, s * 0.2, 0.08, -0.08).scale.set(0.7, 0.6, 1.4);
    }
    return g;
  },
  pulpo(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.SphereGeometry(0.18, 16, 12), m, 0, 0.34, 0).scale.set(1, 1.25, 1);
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.035, 8, 6), mat('#ffffff'), s * 0.08, 0.32, 0.16);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, cx = Math.cos(a), cz = Math.sin(a);
      const curva = new THREE.CatmullRomCurve3([[0, 0.18, 0], [cx * 0.2, 0.07, cz * 0.2], [cx * 0.38, 0.03, cz * 0.38], [cx * 0.5, 0.12, cz * 0.5]].map(v => new THREE.Vector3(...v)));
      parte(g, new THREE.TubeGeometry(curva, 16, 0.03, 6, false), m, 0, 0, 0);
      if (p.fuego) parte(g, new THREE.ConeGeometry(0.035, 0.1, 6), mat('#ffb02e', { brillo: 1 }), cx * 0.5, 0.18, cz * 0.5);
    }
    return g;
  },
  avispas(p, c) {
    const g = new THREE.Group(), bichos = [];
    for (let i = 0; i < (p.cantidad ?? 8); i++) {
      const b = new THREE.Group(); g.add(b);
      parte(b, new THREE.SphereGeometry(0.035, 8, 6), mat(c, { brillo: 0.2 }), 0, 0, 0).scale.set(1, 1, 1.7);
      parte(b, new THREE.SphereGeometry(0.022, 6, 5), mat('#1b1b1b'), 0, 0, -0.06);
      for (const s of [-1, 1]) parte(b, new THREE.BoxGeometry(0.06, 0.004, 0.03), mat('#ffffff', { opacidad: 0.6 }), s * 0.04, 0.02, 0);
      bichos.push(b);
    }
    animaciones.push(t => bichos.forEach((b, i) => { const a = t * (1.5 + i * 0.13) + i; b.position.set(Math.cos(a) * 0.25 + Math.sin(t * 3 + i) * 0.05, 0.1 + Math.sin(a * 1.7) * 0.12, Math.sin(a) * 0.25); b.rotation.y = -a; }));
    return g;
  },

  // ── Vehículos (miran hacia +z) ──
  carro(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), estilo = p.estilo || 'carro', oscuro = mat('#1f2126', { rugosidad: 0.6 });
    const bajo = estilo === 'carreras', largo = estilo === 'limusina' ? 1.25 : 1.05;
    parte(g, new THREE.BoxGeometry(0.58, bajo ? 0.14 : 0.2, largo), m, 0, bajo ? 0.17 : 0.2, 0);
    if (estilo === 'jeep') {
      parte(g, new THREE.BoxGeometry(0.5, 0.18, 0.04), VIDRIO, 0, 0.39, 0.12);
      parte(g, new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), oscuro, 0, 0.3, -largo / 2 - 0.03).rotation.x = Math.PI / 2;
    } else {
      parte(g, new THREE.BoxGeometry(0.48, 0.15, bajo ? 0.38 : 0.5), VIDRIO, 0, bajo ? 0.31 : 0.37, -0.05);
      parte(g, new THREE.BoxGeometry(0.5, 0.03, bajo ? 0.4 : 0.52), m, 0, bajo ? 0.39 : 0.45, -0.05);
    }
    if (bajo) {
      parte(g, new THREE.BoxGeometry(0.6, 0.03, 0.12), m, 0, 0.36, -largo / 2 + 0.04);
      for (const s of [-1, 1]) {
        parte(g, new THREE.BoxGeometry(0.03, 0.14, 0.04), m, s * 0.22, 0.29, -largo / 2 + 0.04);
        parte(g, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), mat('#c9ccd1', { metal: true }), s * 0.12, 0.14, -largo / 2 - 0.04).rotation.x = Math.PI / 2;
      }
    }
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) parte(g, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 16), oscuro, x * 0.3, 0.12, z * (largo / 2 - 0.2)).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.035, 8, 6), mat('#fff6c4', { brillo: 1 }), s * 0.2, 0.22, largo / 2);
    return g;
  },
  tren(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), oscuro = mat('#26272b');
    parte(g, new THREE.BoxGeometry(0.5, 0.08, 1.05), oscuro, 0, 0.16, 0);
    parte(g, new THREE.CylinderGeometry(0.18, 0.18, 0.6, 16), m, 0, 0.38, 0.17).rotation.x = Math.PI / 2;
    parte(g, new THREE.BoxGeometry(0.46, 0.42, 0.34), m, 0, 0.41, -0.3);
    parte(g, new THREE.BoxGeometry(0.52, 0.04, 0.4), oscuro, 0, 0.64, -0.3);
    parte(g, new THREE.CylinderGeometry(0.05, 0.07, 0.2, 10), oscuro, 0, 0.62, 0.35);
    for (const s of [-1, 1]) for (const z of [-0.3, 0, 0.3]) parte(g, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 14), oscuro, s * 0.26, 0.1, z).rotation.z = Math.PI / 2;
    if (p.cruz) { const oro = mat('#d4af37', { metal: true }); parte(g, new THREE.BoxGeometry(0.04, 0.2, 0.04), oro, 0, 0.66, 0.05); parte(g, new THREE.BoxGeometry(0.13, 0.04, 0.04), oro, 0, 0.7, 0.05); }
    parte(g, new THREE.ConeGeometry(0.2, 0.22, 4), oscuro, 0, 0.14, 0.58).rotation.x = Math.PI / 2;
    return g;
  },
  avion(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), oscuro = mat('#26272b');
    parte(g, new THREE.CylinderGeometry(0.1, 0.07, 0.95, 14), m, 0, 0.35, 0).rotation.x = Math.PI / 2;
    parte(g, new THREE.BoxGeometry(1.2, 0.03, 0.24), m, 0, 0.33, 0.08);
    parte(g, new THREE.BoxGeometry(0.4, 0.03, 0.14), m, 0, 0.38, -0.42);
    parte(g, new THREE.BoxGeometry(0.03, 0.18, 0.14), m, 0, 0.46, -0.42);
    const helice = parte(g, new THREE.BoxGeometry(0.4, 0.04, 0.02), oscuro, 0, 0.35, 0.5);
    animaciones.push(t => { helice.rotation.z = t * 20; });
    for (const s of [-1, 1]) {
      parte(g, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), oscuro, s * 0.15, 0.08, 0.12).rotation.z = Math.PI / 2;
      parte(g, new THREE.CylinderGeometry(0.015, 0.015, 0.22, 5), oscuro, s * 0.15, 0.2, 0.12);
    }
    return g;
  },
  bicicleta(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal'), negro = mat('#1f2126');
    for (const z of [-0.3, 0.3]) parte(g, new THREE.TorusGeometry(0.2, 0.025, 8, 24), negro, 0, 0.22, z).rotation.y = Math.PI / 2;
    const P = { trasera: [0, 0.22, -0.3], pedal: [0, 0.2, 0], asiento: [0, 0.5, -0.1], manubrio: [0, 0.55, 0.24], delantera: [0, 0.22, 0.3] };
    for (const [a, b] of [['trasera', 'pedal'], ['pedal', 'asiento'], ['asiento', 'manubrio'], ['manubrio', 'delantera'], ['trasera', 'asiento'], ['pedal', 'manubrio']]) barra(g, P[a], P[b], 0.018, m);
    parte(g, new THREE.BoxGeometry(0.08, 0.03, 0.14), negro, 0, 0.52, -0.1);
    parte(g, new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), negro, 0, 0.56, 0.24).rotation.z = Math.PI / 2;
    return g;
  },

  // ── Objetos ──
  guitarra(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), mastil = mat(p.colorMastil || '#6b4a2f');
    parte(g, new THREE.SphereGeometry(0.2, 18, 12), m, 0, 0.25, 0).scale.set(1, 1, 0.35);
    parte(g, new THREE.SphereGeometry(0.15, 18, 12), m, 0, 0.5, 0).scale.set(1, 1, 0.35);
    parte(g, new THREE.CylinderGeometry(0.05, 0.05, 0.02, 14), mat('#1f2126'), 0, 0.33, 0.07).rotation.x = Math.PI / 2;
    parte(g, new THREE.BoxGeometry(0.06, 0.48, 0.03), mastil, 0, 0.85, 0);
    parte(g, new THREE.BoxGeometry(0.09, 0.12, 0.03), mastil, 0, 1.13, 0);
    g.rotation.z = 0.25;
    const fuera = new THREE.Group(); fuera.add(g); return fuera;
  },
  tanque(p, c) {
    const fuera = new THREE.Group(), g = new THREE.Group(), m = matPieza(c, p.material);
    if (p.acostado) { g.position.y = 0.14; g.rotation.z = Math.PI / 2; } else g.position.y = 0.47;
    fuera.add(g);
    parte(g, new THREE.CylinderGeometry(0.14, 0.14, 0.66, 20), m, 0, 0, 0);
    for (const s of [-1, 1]) parte(g, new THREE.SphereGeometry(0.14, 18, 10), m, 0, s * 0.33, 0);
    parte(g, new THREE.CylinderGeometry(0.145, 0.145, 0.1, 20), mat('#ffffff'), 0, 0.05, 0);
    parte(g, new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), mat('#8e959c', { metal: true }), 0, 0.51, 0);
    return fuera;
  },
  sombrilla(p, c) {
    const g = new THREE.Group();
    parte(g, new THREE.CylinderGeometry(0.015, 0.015, 1.45, 6), mat('#3b3f45'), 0, 0.72, 0);
    parte(g, new THREE.ConeGeometry(0.6, 0.25, 16, 1, true), mat(c, { doble: true, rugosidad: 0.6 }), 0, 1.5, 0);
    if (p.luz) parte(g, new THREE.SphereGeometry(0.08, 12, 10), mat('#fff3a0', { brillo: 1 }), 0, 1.32, 0);
    return g;
  },
  lluvia(p, c) {
    const g = new THREE.Group(), gotas = [], gota = mat(c, { opacidad: 0.7, brillo: 0.3 }), rnd = azar(3);
    for (let i = 0; i < 26; i++) gotas.push({ m: parte(g, new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), gota, (rnd() - 0.5) * 1.2, 0, (rnd() - 0.5) * 1.2), f: rnd() });
    animaciones.push(t => gotas.forEach(d => { d.m.position.y = 1.8 - ((t * 1.4 + d.f) % 1) * 1.8; }));
    return g;
  },
  balanza(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal');
    parte(g, new THREE.CylinderGeometry(0.12, 0.15, 0.05, 16), m, 0, 0.025, 0);
    parte(g, new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), m, 0, 0.5, 0);
    const astil = new THREE.Group(); astil.position.y = 0.95; g.add(astil);
    parte(astil, new THREE.BoxGeometry(0.8, 0.025, 0.025), m, 0, 0, 0);
    for (const s of [-1, 1]) {
      parte(astil, new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4), m, s * 0.38, -0.15, 0);
      parte(astil, new THREE.CylinderGeometry(0.14, 0.1, 0.03, 16), m, s * 0.38, -0.3, 0);
    }
    animaciones.push(t => { astil.rotation.z = Math.sin(t * 0.8) * 0.12; });
    return g;
  },
  bombilla(p, c) {
    const g = new THREE.Group();
    parte(g, new THREE.CylinderGeometry(0.07, 0.06, 0.12, 12), mat('#c9ccd1', { metal: true }), 0, 0.06, 0);
    parte(g, new THREE.SphereGeometry(0.16, 18, 14), mat(c, { brillo: 0.9, opacidad: 0.85 }), 0, 0.27, 0);
    return g;
  },
  banano(p, c) {
    const g = new THREE.Group();
    parte(g, new THREE.TorusGeometry(0.22, 0.045, 8, 20, Math.PI * 0.7), matPieza(c), 0, 0.05, 0).rotation.x = -Math.PI / 2;
    return g;
  },
  huevo(p, c) {
    const g = new THREE.Group();
    parte(g, new THREE.SphereGeometry(0.14, 18, 14), matPieza(c, p.material), 0, 0.18, 0).scale.set(1, 1.3, 1);
    return g;
  },
  rifle(p, c) {
    const g = new THREE.Group(), madera = matPieza(c);
    parte(g, new THREE.CylinderGeometry(0.018, 0.018, 0.75, 8), mat('#3b3f45', { metal: true }), 0, 0, 0.3).rotation.x = Math.PI / 2;
    parte(g, new THREE.BoxGeometry(0.05, 0.1, 0.35), madera, 0, -0.03, -0.18);
    parte(g, new THREE.BoxGeometry(0.04, 0.12, 0.05), madera, 0, -0.1, -0.02);
    return g;
  },
  espada(p, c) {
    const g = new THREE.Group(), largo = p.largo ?? 0.7;
    parte(g, new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), mat('#3b3f45', { metal: true }), 0, 0.08, 0);
    parte(g, new THREE.CylinderGeometry(0.018, 0.018, largo, 10), mat(c, { brillo: 1 }), 0, 0.16 + largo / 2, 0);
    return g;
  },
  volcan(p, c) {
    const g = new THREE.Group(), humo = [];
    parte(g, new THREE.CylinderGeometry(0.14, 0.55, 0.6, 18), matPieza(c), 0, 0.3, 0);
    parte(g, new THREE.CylinderGeometry(0.12, 0.12, 0.02, 14), mat('#ff5a1f', { brillo: 1 }), 0, 0.6, 0);
    for (let i = 0; i < 6; i++) humo.push(parte(g, new THREE.SphereGeometry(0.1, 10, 8), mat(p.humo || '#bbbbbb', { opacidad: 0.6 }), 0, 0.7, 0));
    animaciones.push(t => humo.forEach((h, i) => { const f = (t * 0.25 + i / humo.length) % 1; h.position.set(Math.sin(i * 2) * 0.1 * f, 0.65 + f * 0.9, -f * 0.2); h.scale.setScalar(0.6 + f * 1.4); }));
    return g;
  },
  estanque(p, c) {
    const g = new THREE.Group();
    parte(g, new THREE.CylinderGeometry(0.48, 0.5, 0.1, 24), mat(p.colorPiedra || '#9c968a'), 0, 0.05, 0);
    parte(g, new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24), mat(c, { opacidad: 0.85, rugosidad: 0.2 }), 0, 0.1, 0);
    return g;
  },
  pila(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), rnd = azar(11);
    for (let i = 0; i < 22; i++) {
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.42, h = (1 - r / 0.45) * 0.22;
      parte(g, new THREE.DodecahedronGeometry(0.07 + rnd() * 0.04), m, Math.cos(a) * r, 0.05 + h * rnd(), Math.sin(a) * r).rotation.set(rnd() * 3, rnd() * 3, 0);
    }
    return g;
  },
  mesa(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material);
    parte(g, new THREE.BoxGeometry(0.6, 0.04, 0.4), m, 0, 0.42, 0);
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) parte(g, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), m, x * 0.26, 0.2, z * 0.16);
    return g;
  },
  motor(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal'), pistones = [];
    parte(g, new THREE.BoxGeometry(0.34, 0.2, 0.26), m, 0, 0.1, 0);
    for (let i = 0; i < 3; i++) pistones.push(parte(g, new THREE.CylinderGeometry(0.04, 0.04, 0.14, 10), m, -0.1 + i * 0.1, 0.25, 0));
    const ventilador = parte(g, new THREE.TorusGeometry(0.08, 0.015, 6, 16), mat('#3b3f45'), 0, 0.12, 0.15);
    animaciones.push(t => { pistones.forEach((k, i) => { k.position.y = 0.25 + Math.sin(t * 12 + i * 2) * 0.03; }); ventilador.rotation.z = t * 10; });
    return g;
  },
  espejo(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material ?? 'metal'), r = 0.12;
    parte(g, new THREE.CylinderGeometry(0.03, 0.05, 0.45, 8), mat('#3b3f45'), 0, 0.22, 0);
    const panel = new THREE.Group(); panel.position.y = 0.5; panel.rotation.x = 1.0; g.add(panel);
    const centros = [[0, 0]];
    for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; centros.push([Math.sin(a) * r * 1.8, Math.cos(a) * r * 1.8]); }
    for (const [x, z] of centros) parte(panel, new THREE.CylinderGeometry(r, r, 0.025, 6), m, x, 0, z);
    return g;
  },
  estrella(p, c) {
    const g = new THREE.Group(), s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.08 : 0.2, a = i * Math.PI / 5 + Math.PI / 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const m = parte(g, new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), mat(c, { brillo: 0.9 }), 0, 0.2, 0);
    animaciones.push(t => { m.rotation.y = t * 1.2; });
    return g;
  },
  viga(p, c) {
    const g = new THREE.Group(), m = matPieza(c, p.material), L = p.largo ?? 1.0;
    parte(g, new THREE.BoxGeometry(L, 0.02, 0.14), m, 0, 0.01, 0);
    parte(g, new THREE.BoxGeometry(L, 0.14, 0.02), m, 0, 0.09, 0);
    parte(g, new THREE.BoxGeometry(L, 0.02, 0.14), m, 0, 0.17, 0);
    return g;
  },
  humo(p, c) {
    const g = new THREE.Group(), nubes = [];
    for (let i = 0; i < 7; i++) nubes.push(parte(g, new THREE.SphereGeometry(0.08, 10, 8), mat(c, { opacidad: 0.55, brillo: 0.2 }), 0, 0, 0));
    animaciones.push(t => nubes.forEach((n, i) => { const f = (t * 0.5 + i / nubes.length) % 1; n.position.set(Math.sin(i * 2.3) * 0.15 * f, 0.05 + f * 0.35, -f * 0.5); n.scale.setScalar(0.5 + f * 1.5); }));
    return g;
  },
  burbujas(p, c) {
    const g = new THREE.Group(), bs = [];
    for (let i = 0; i < 9; i++) bs.push(parte(g, new THREE.SphereGeometry(0.025 + (i % 3) * 0.012, 8, 6), mat(c, { opacidad: 0.6, brillo: 0.4 }), 0, 0, 0));
    animaciones.push(t => bs.forEach((b, i) => { const f = (t * 0.3 + i / bs.length) % 1; b.position.set(Math.sin(i * 2.1) * 0.35, f * 1.6, Math.cos(i * 1.7) * 0.35); }));
    return g;
  },

  // Chorro de agua con gotas que caen en abanico: alto (del chorro), radio (hasta dónde caen las gotas).
  chorro(p, c) {
    const g = new THREE.Group(), agua = mat(c, { opacidad: 0.8, brillo: 0.3, rugosidad: 0.15 });
    const alto = p.alto ?? 0.35, radio = p.radio ?? 0.4;
    parte(g, new THREE.CylinderGeometry(0.018, 0.035, alto, 10), agua, 0, alto / 2, 0);
    const gotas = [];
    for (let i = 0; i < 16; i++) gotas.push(parte(g, new THREE.SphereGeometry(0.03, 8, 6), agua, 0, 0, 0));
    animaciones.push(t => gotas.forEach((m, i) => {
      const f = (t * 0.7 + i / gotas.length) % 1, a = i * 2.4;
      m.position.set(Math.cos(a) * radio * f, alto + alto * 0.6 * f - (alto * 1.6) * f * f, Math.sin(a) * radio * f);
    }));
    return g;
  },

  // ── Modelo 3D externo (modelos/<nombre>.js, ver herramientas/agregar-modelo.ps1) ──
  // Campos: nombre, alto (m, por defecto 1.3), ancho (m, tope, por defecto 1.3), pose (nombre de una
  // animación del modelo, para dejarlo quieto en esa postura) o animacion (para repetirla sin parar, a la
  // «velocidad» dada; 1 es la normal). Con «color» o «material», el modelo se repinta de un solo color (por
  // ejemplo, una estatua de metal); sin ellos conserva sus colores.
  modelo(p, c) {
    const g = new THREE.Group(), guardado = (window.MODELOS_CIUDAD || {})[p.nombre];
    if (!guardado) { avisos.push(`No encuentro el modelo «${p.nombre}» en modelos/ (se agrega con herramientas/agregar-modelo.ps1 y se nombra en datos/indice.js).`); return g; }
    const bytes = Uint8Array.from(atob(guardado.glb), ch => ch.charCodeAt(0)).buffer;
    new GLTFLoader().parseAsync(bytes, '').then(gltf => {
      const m = gltf.scene;
      const nombreClip = p.animacion || p.pose;
      if (nombreClip) {
        const clip = THREE.AnimationClip.findByName(gltf.animations, nombreClip);
        if (!clip) avisos.push(`El modelo «${p.nombre}» no tiene la animación «${nombreClip}». Tiene: ${gltf.animations.map(a => a.name).join(', ') || 'ninguna'}.`);
        else {
          const mezclador = new THREE.AnimationMixer(m), accion = mezclador.clipAction(clip);
          accion.timeScale = p.velocidad ?? 1;
          accion.time = Math.random() * clip.duration;   // que dos copias del mismo modelo no vayan iguales
          accion.play(); mezclador.update(0);
          if (p.animacion) animarMezclador(mezclador);
        }
      }
      if (p.color || p.material) {
        const repinte = matPieza(p.color || c, p.material);
        m.traverse(o => { if (o.isMesh) o.material = repinte; });
      }
      // Ajustar el tamaño (alto pedido, sin pasar del ancho) y apoyar la base en el pedestal, centrado.
      m.updateMatrixWorld(true);
      let caja = new THREE.Box3().setFromObject(m, true), tam = caja.getSize(new THREE.Vector3());
      const escala = Math.min((p.alto ?? 1.3) / tam.y, (p.ancho ?? 1.3) / Math.max(tam.x, tam.z));
      m.scale.multiplyScalar(escala);
      m.updateMatrixWorld(true);
      caja = new THREE.Box3().setFromObject(m, true);
      const centro = caja.getCenter(new THREE.Vector3());
      m.position.x -= centro.x; m.position.z -= centro.z; m.position.y -= caja.min.y;
      g.add(m);
    }).catch(e => console.error(`No pude leer el modelo «${p.nombre}»:`, e));
    return g;
  }
};
// Créditos de los modelos que lo exigen (CC-BY), para la portada.
function creditosModelos() {
  return Object.entries(window.MODELOS_CIUDAD || {}).filter(([, m]) => m.licencia !== 'CC0')
    .map(([, m]) => `«${m.titulo}», de ${m.autor} (${m.licencia}, ${m.fuente})`);
}
// Cilindro entre dos puntos (para armazones como el de la bicicleta).
function barra(grupo, a, b, r, material) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), material);
  m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  grupo.add(m); return m;
}
function construirPieza(p, colorBase) {
  const f = p && PIEZAS[p.tipo];
  if (!f) { avisos.push(`Pieza desconocida «${p && p.tipo}». Usa: ${Object.keys(PIEZAS).join(', ')}.`); return null; }
  const o = f(p, p.color || colorBase || '#cccccc');
  const [x = 0, y = 0, z = 0] = p.pos || [];
  o.position.set(x, y, z);
  if (p.rot) { const [a = 0, b = 0, d = 0] = p.rot; o.rotation.set(a * Math.PI / 180, b * Math.PI / 180, d * Math.PI / 180); }
  if (p.escala != null) { const e = Array.isArray(p.escala) ? p.escala : [p.escala, p.escala, p.escala]; o.scale.set(...e); }
  if (p.movimiento) aplicarMovimiento(o, p.movimiento, p.velocidad ?? 1);   // animaciones/movimientos.js
  return o;
}
