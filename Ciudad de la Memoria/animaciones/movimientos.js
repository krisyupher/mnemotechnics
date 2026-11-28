// Ciudad de la Memoria · Movimientos reutilizables para cualquier pieza o modelo de una escena.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// En los datos: { "tipo": …, "movimiento": "respirar", "velocidad": 1 }. Cada movimiento parte de la
// posición, el giro y el tamaño que la pieza ya tiene (pos, rot, escala) y oscila alrededor de ellos.
// Para agregar uno nuevo: una entrada más en MOVIMIENTOS (revisar-datos.mjs las lee de aquí).
const MOVIMIENTOS = {
  respirar(o, base, t) { const s = Math.sin(t * 1.6); o.scale.set(base.escala.x * (1 - 0.015 * s), base.escala.y * (1 + 0.035 * s), base.escala.z * (1 - 0.015 * s)); },
  flotar(o, base, t) { o.position.y = base.pos.y + 0.06 + 0.06 * Math.sin(t * 1.2); },
  girar(o, base, t) { o.rotation.y = base.rot.y + t * 0.6; },
  balancear(o, base, t) { o.rotation.z = base.rot.z + 0.09 * Math.sin(t * 1.3); },
  saltar(o, base, t) { o.position.y = base.pos.y + 0.12 * Math.abs(Math.sin(t * 2.2)); }
};

function aplicarMovimiento(o, nombre, velocidad) {
  const mover = MOVIMIENTOS[nombre];
  if (!mover) { avisos.push(`Movimiento desconocido «${nombre}». Usa: ${Object.keys(MOVIMIENTOS).join(', ')}.`); return; }
  const base = { pos: o.position.clone(), rot: o.rotation.clone(), escala: o.scale.clone() };
  const fase = Math.random() * 10;   // que no se muevan todos al mismo tiempo
  animaciones.push(t => mover(o, base, t * velocidad + fase));
}

// Avanza un mezclador de animaciones de un modelo (escenas/piezas.js, pieza «modelo») en cada cuadro.
function animarMezclador(mezclador) {
  let antes = null;
  animaciones.push(t => {
    const dt = antes === null ? 0 : Math.min(0.1, t - antes);
    antes = t;
    mezclador.update(dt);
  });
}
