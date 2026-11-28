// Ciudad de la Memoria · Objetos sueltos con física real (cannon-es): átomos, matraces y cajas.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Objetos sueltos (física con cannon-es) ─────────────────────────
// Solo los objetos sueltos usan la librería. El jugador conserva su control propio (fisica/jugador.js),
// con escaleras y ascensor. Los muros que frenan a los objetos se copian de «colisiones» al arrancar.
// Hoy todos los objetos están a ras de suelo (jardín y piso 1), así que el mundo físico tiene un suelo
// plano y solo los obstáculos bajos; si algún día hay objetos en pisos altos, habrá que agregar sus suelos.
const GRAVEDAD_OBJETOS = 15;
const ALTO_OBSTACULOS = 2.4;   // solo se copian los obstáculos que empiezan por debajo de esta altura
let mundoFisico = null;

// Registra un objeto; su cuerpo físico se crea en iniciarFisica(), cuando ya existen todos los muros.
function crearObjeto(x, y, z, tipo, semilla) {
  const g = new THREE.Group(); escena.add(g);
  let r;
  if (tipo === 'atomo') {
    r = 0.38;
    const c = ['#ff7043', '#4fc3f7', '#9ccc65', '#ffca28', '#b388ff'][semilla % 5];
    malla(new THREE.SphereGeometry(0.2, 16, 12), mat(c, { brillo: 0.3 }), 0, 0, 0, g);
    for (let i = 0; i < 2; i++) { const o = malla(new THREE.TorusGeometry(0.34, 0.025, 6, 30), mat('#e6f7ff', { brillo: 0.5 }), 0, 0, 0, g); o.rotation.set(i ? 1.2 : 0.3, i * 1.4, 0); }
  } else if (tipo === 'caja') {
    r = 0.3;   // medio lado
    malla(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat('#b07a4a', { rugosidad: 0.9 }), 0, 0, 0, g);
    for (const s of [-1, 1]) malla(new THREE.BoxGeometry(0.62, 0.06, 0.62), mat('#7a5230'), 0, s * 0.22, 0, g);
    const etiqueta = planoTexto([{ t: '⚗', tam: 120, color: '#1b1f29' }, { t: 'REACTIVOS', tam: 40, color: '#1b1f29' }], 0.42, 0.34, { fondo: '#ffd23f', radio: 8, px: 400 });
    etiqueta.position.z = 0.305; g.add(etiqueta);
  } else {
    r = 0.32;
    malla(new THREE.CylinderGeometry(0.09, 0.3, 0.45, 20), VIDRIO, 0, -0.05, 0, g);
    malla(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 14), VIDRIO, 0, 0.27, 0, g);
    malla(new THREE.CylinderGeometry(0.17, 0.28, 0.2, 20), mat(['#5ad14a', '#ff6b8b', '#5ad1ff'][semilla % 3], { opacidad: 0.8, brillo: 0.3 }), 0, -0.16, 0, g);
  }
  // x, y, z: la base del objeto (y es la altura del piso donde se apoya); se actualizan en cada cuadro.
  const o = { g, tipo, r, x, y, z, cuerpo: null };
  g.position.set(x, y + r, z);
  objetos.push(o);
  return o;
}

// Copia un obstáculo de «colisiones» como cuerpo fijo del mundo físico.
function obstaculoFisico(c) {
  const h = c.y1 - c.y0, ym = (c.y0 + c.y1) / 2;
  // La posición y el giro se dan al crear el cuerpo: si se cambian después, la búsqueda de choques
  // (SAPBroadphase) no ve los cuerpos fijos.
  const fijo = (cx, cz, mx, mz, angulo) => {
    const quaternion = new CANNON.Quaternion();
    if (angulo) quaternion.setFromAxisAngle(new CANNON.Vec3(0, 1, 0), angulo);
    mundoFisico.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(mx, h / 2, mz)), position: new CANNON.Vec3(cx, ym, cz), quaternion }));
  };
  if (c.tipo === 'caja') fijo((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, Math.max(0.01, (c.x1 - c.x0) / 2), Math.max(0.01, (c.z1 - c.z0) / 2));
  else if (c.tipo === 'seg') {
    const dx = c.bx - c.ax, dz = c.bz - c.az;
    fijo((c.ax + c.bx) / 2, (c.az + c.bz) / 2, c.g / 2, Math.hypot(dx, dz) / 2, Math.atan2(dx, dz));
  } else if (c.tipo === 'punto') {
    mundoFisico.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Cylinder(c.r, c.r, h, 12), position: new CANNON.Vec3(c.x, ym, c.z) }));
  } else if (c.tipo === 'arco') {
    // Un muro curvo se aproxima con tramos rectos de alrededor de un metro.
    const n = Math.max(1, Math.ceil((c.a1 - c.a0) * c.r / 1.0)), paso = (c.a1 - c.a0) / n;
    const medio = c.r * Math.sin(paso / 2) + 0.05;
    for (let k = 0; k < n; k++) {
      const a = c.a0 + (k + 0.5) * paso;
      fijo(c.cx - c.r * Math.sin(a), c.cz + c.r * Math.cos(a), c.g / 2, medio, Math.atan2(-Math.cos(a), -Math.sin(a)));
    }
  }
}

// Arma el mundo físico: suelo, obstáculos bajos y un cuerpo por objeto. Se llama desde inicio.js.
function iniciarFisica() {
  mundoFisico = new CANNON.World({ gravity: new CANNON.Vec3(0, -GRAVEDAD_OBJETOS, 0) });
  mundoFisico.broadphase = new CANNON.SAPBroadphase(mundoFisico);   // rápido con muchos cuerpos fijos
  mundoFisico.allowSleep = true;
  mundoFisico.defaultContactMaterial.friction = 0.35;
  mundoFisico.defaultContactMaterial.restitution = 0.4;
  const tumbado = new CANNON.Quaternion(); tumbado.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
  mundoFisico.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), quaternion: tumbado }));
  for (const c of colisiones) if (c.y0 < ALTO_OBSTACULOS && c.y1 > 0.05) obstaculoFisico(c);
  for (const o of objetos) {
    const forma = o.tipo === 'caja' ? new CANNON.Box(new CANNON.Vec3(o.r, o.r, o.r)) : new CANNON.Sphere(o.r);
    const b = new CANNON.Body({ mass: o.tipo === 'caja' ? 2 : 1, shape: forma, linearDamping: 0.25, angularDamping: 0.35, position: new CANNON.Vec3(o.x, o.y + o.r, o.z) });
    b.sleepSpeedLimit = 0.2; b.sleepTimeLimit = 0.6;
    mundoFisico.addBody(b);
    o.cuerpo = b;
  }
}

// Cambia la velocidad de un objeto (golpes y empujones) y lo despierta si estaba quieto.
function empujarObjeto(o, vx, vy, vz) {
  const v = o.cuerpo.velocity;
  v.x += vx; v.z += vz; if (vy) v.y = Math.max(v.y, vy);
  o.cuerpo.wakeUp();
}

function moverObjetos(dt) {
  if (mundoFisico) {
    // el jugador los empuja al caminar contra ellos
    for (const o of objetos) {
      const p = o.cuerpo.position, dx = p.x - jugador.x, dz = p.z - jugador.z, d = Math.hypot(dx, dz);
      if (d < RADIO + o.r && d > 1e-3 && Math.abs(p.y - o.r - jugador.suelo) < 1) empujarObjeto(o, dx / d * 3, 0, dz / d * 3);
    }
    mundoFisico.step(1 / 60, dt, 4);
    for (const o of objetos) {
      const p = o.cuerpo.position, q = o.cuerpo.quaternion;
      o.g.position.set(p.x, p.y, p.z); o.g.quaternion.set(q.x, q.y, q.z, q.w);
      o.x = p.x; o.y = p.y - o.r; o.z = p.z;
    }
  }
  for (const o of obras) {
    o.vel += (-60 * o.ang - 4 * o.vel) * dt; o.ang += o.vel * dt;
    o.grupo.rotation.x = o.ang;
  }
}
