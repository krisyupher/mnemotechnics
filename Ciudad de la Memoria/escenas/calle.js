// Ciudad de la Memoria · Calle, aceras, faroles y letreros.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Calle ─────────────────────────
function construirCalle() {
  const minX = edificios.length ? edificios[0].bx : 0, maxX = edificios.length ? edificios[edificios.length - 1].bx : 0;
  const x0 = minX - 140, x1 = maxX + 140;
  caja(x0, x1, -0.5, -0.02, -320, 180, '#7fae5b');
  caja(x0, x1, -0.3, -0.008, -14, -6, '#55585c');
  caja(x0, x1, -0.3, 0.0, -17.5, -14, '#b9b4aa');
  caja(x0, x1, -0.3, 0.0, -6, -2.5, '#b9b4aa');
  for (let x = x0 + 20; x < x1 - 20; x += 8) caja(x, x + 3, -0.008, -0.004, -10.1, -9.9, '#f2f2f2');
  for (let x = x0 + 10; x < x1 - 10; x += 20) {
    if (edificios.some(e => Math.abs(e.bx - x) < 8)) continue;
    caja(x - 0.08, x + 0.08, 0, 4.2, -3.3, -3.14, '#3b3f45', true);
    malla(new THREE.SphereGeometry(0.28, 16, 12), mat('#fff3c4', { brillo: 0.9 }), x, 4.35, -3.22);
  }
  for (const e of edificios) {
    const F = TORRES.entrada.fondo, M = e.torres[0].M;
    letreroL(M, [{ t: e.nombre.toUpperCase(), tam: 120 }, { t: `${e.n} ${e.n === 1 ? 'piso' : 'pisos'}`, tam: 56, peso: 'normal' }], 12, 1.8, 0, 4.65, F + 0.18, '+tz', { fondo: '#2a2420', borde: '#e8a33d' });
    letreroL(M, [{ t: e.nombre.toUpperCase(), tam: 130 }], 18, 2.4, 0, e.n * H + H + 1.6, F - 0.2, '+tz', { fondo: '#2a2420', borde: '#e8a33d' });
    cajaL(M, -8.6, -8.3, e.n * H + H, e.n * H + H + 2.9, F - 0.4, F - 0.1, '#3a332c'); cajaL(M, 8.3, 8.6, e.n * H + H, e.n * H + H + 2.9, F - 0.4, F - 0.1, '#3a332c');
    cajaL(M, -3, 3, -0.3, 0.02, F, F + 4, '#b9b4aa');
    letrero([{ t: e.nombre, tam: 70 }, { t: '↑ entrada', tam: 50, peso: 'normal' }], 3.4, 1.1, e.bx + 4.6, 1.9, -2.6, 0);
  }
  letrero([{ t: datos.nombre || 'Ciudad de la Memoria', tam: 90 }], 6, 1.1, minX - 8, 2.2, -2.6, 0, { fondo: '#2a2420', borde: '#e8a33d' });
}
