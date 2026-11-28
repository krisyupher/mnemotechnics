// Ciudad de la Memoria · Torres de escaleras y ascensor, y pasillos.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Torres (sistema local) ─────────────────────────
// Marco local de una torre pegada al edificio en el ángulo «a»: x a lo ancho, tz hacia afuera.
function marcoTorre(e, a) {
  const O = pol(e, a, e.Rext + 0.5), u = { x: -Math.sin(a), z: Math.cos(a) }, v = { x: Math.cos(a), z: Math.sin(a) };
  const aMundo = (x, tz) => ({ x: O.x + x * v.x + tz * u.x, z: O.z + x * v.z + tz * u.z });
  return {
    a, O, aMundo,
    aLocal: (px, pz) => { const dx = px - O.x, dz = pz - O.z; return { x: dx * v.x + dz * v.z, tz: dx * u.x + dz * u.z }; },
    rect: (x0, x1, z0, z1) => { const p = aMundo(x0, z0), q = aMundo(x1, z1); return { x0: Math.min(p.x, q.x), x1: Math.max(p.x, q.x), z0: Math.min(p.z, q.z), z1: Math.max(p.z, q.z) }; },
    rot: dir => ({ '+tz': -a, '-tz': Math.PI - a, '+x': Math.PI / 2 - a, '-x': -Math.PI / 2 - a })[dir]
  };
}
function cajaL(M, x0, x1, y0, y1, z0, z1, material, colisiona) { const r = M.rect(x0, x1, z0, z1); return caja(r.x0, r.x1, y0, y1, r.z0, r.z1, material, colisiona); }
// Muro local a lo largo de x en tz fijo (cA = cara de tz menor) o a lo largo de tz en x fijo (cA = cara de x menor).
function muroL(M, eje, a0, a1, fijo, y0, y1, cA, cB, huecos = [], g = 0.3) {
  const tramo = (a, b, ya, yb) => {
    if (b - a < 0.01 || yb - ya < 0.01) return;
    const r = (p, q) => eje === 'x' ? [a, b, p, q] : [p, q, a, b];
    if (cA === cB) cajaL(M, ...r(fijo - g / 2, fijo + g / 2).slice(0, 2), ya, yb, ...r(fijo - g / 2, fijo + g / 2).slice(2), cA);
    else {
      cajaL(M, ...r(fijo - g / 2, fijo).slice(0, 2), ya, yb, ...r(fijo - g / 2, fijo).slice(2), cA);
      cajaL(M, ...r(fijo, fijo + g / 2).slice(0, 2), ya, yb, ...r(fijo, fijo + g / 2).slice(2), cB);
    }
    const k = M.rect(...r(fijo - g / 2, fijo + g / 2));
    colisiones.push({ tipo: 'caja', x0: k.x0, x1: k.x1, z0: k.z0, z1: k.z1, y0: ya, y1: yb });
  };
  let p = a0;
  for (const [h0, h1, alto] of [...huecos].sort((s, q) => s[0] - q[0])) {
    tramo(p, h0, y0, y1);
    if (alto != null) tramo(h0, h1, y0 + alto, y1);
    p = h1;
  }
  tramo(p, a1, y0, y1);
}
function losaL(M, x0, x1, z0, z1, y0, y1, huecos, material) {
  const xs = new Set([x0, x1]), zs = new Set([z0, z1]);
  for (const h of huecos) { xs.add(h.x0); xs.add(h.x1); zs.add(h.z0); zs.add(h.z1); }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) {
    const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2;
    if (huecos.some(h => cx > h.x0 && cx < h.x1 && cz > h.z0 && cz < h.z1)) continue;
    cajaL(M, X[i], X[i + 1], y0, y1, Z[j], Z[j + 1], material);
  }
}
function letreroL(M, lineas, w, h, x, y, tz, dir, op) { const p = M.aMundo(x, tz); return letrero(lineas, w, h, p.x, y, p.z, M.rot(dir), op); }

function construirTorre(e, a, cfg, nombre, referencia, fach) {
  const M = marcoTorre(e, a), n = e.n, F = cfg.fondo;
  const t = { e, M, cfg, nombre, referencia, cabinaY: 0, objetivo: null, cabina: null };
  const paredFuera = cfg.vidrio ? VIDRIO : fach;
  const carril = c => ({ x0: cfg.escX0, x1: cfg.escX1, z0: cfg.carriles[c].z0, z1: cfg.carriles[c].z1 });
  const pie = c => c === 0 ? cfg.escX0 : cfg.escX1, cima = c => c === 0 ? cfg.escX1 : cfg.escX0;
  for (let g = 0; g <= n; g++) {
    const y = g * H, yt = y + H - LOSA;
    if (g === 0) cajaL(M, cfg.x0, cfg.x1, -0.3, 0.03, 0, F, COLOR.suelo);
    else losaL(M, cfg.x0, cfg.x1, 0, F, y - LOSA, y, [cfg.asc, carril(carrilDe(g - 1))].filter(Boolean), COLOR.losa);
    muroL(M, 'x', cfg.x0, cfg.x1, 0, y, yt, fach, COLOR.vestibulo, [[-PUERTA, PUERTA, ALTO_PUERTA]]);
    muroL(M, 'x', cfg.x0, cfg.x1, F, y, yt, COLOR.vestibulo, paredFuera, g === 0 && cfg.puertaFrente ? [[-PUERTA, PUERTA, ALTO_PUERTA]] : []);
    muroL(M, 'z', 0, F, cfg.x0, y, yt, paredFuera, COLOR.vestibulo);
    muroL(M, 'z', 0, F, cfg.x1, y, yt, COLOR.vestibulo, paredFuera, g === 0 && cfg.puertaLado ? [[cfg.puertaLado[0], cfg.puertaLado[1], ALTO_PUERTA]] : []);
    if (cfg.asc) {
      const A = cfg.asc;
      muroL(M, 'x', A.x0, A.x1, A.z0, y, yt, COLOR.vestibulo, COLOR.hueco);
      muroL(M, 'z', A.z0, A.z1, A.x1, y, yt, COLOR.hueco, COLOR.vestibulo, [[A.z0 + 1.5, A.z1 - 1.5, 3.2]]);
      letreroL(M, [{ t: 'ASCENSOR', tam: 60 }, { t: `teclas 1–${Math.min(9, n + 1)} · R sube · F baja`, tam: 34, peso: 'normal' }], 2.6, 0.9, A.x1 + 0.17, y + 3.75, (A.z0 + A.z1) / 2, '+x');
    }
    muroL(M, 'x', cfg.escX0, cfg.escX1, cfg.carriles[0].z0, y, yt, COLOR.vestibulo, COLOR.escalera);
    muroL(M, 'x', cfg.escX0, cfg.escX1, cfg.carriles[1].z0, y, yt, COLOR.escalera, COLOR.escalera);
    if (g < n) {
      const c = carrilDe(g), x0 = pie(c), dir = c === 0 ? 1 : -1, pasos = 20, largo = (cfg.escX1 - cfg.escX0) / pasos;
      for (let s = 0; s < pasos; s++) {
        const p = x0 + dir * s * largo, q = p + dir * largo;
        cajaL(M, Math.min(p, q), Math.max(p, q), y, y + (s + 1) * H / pasos, cfg.carriles[c].z0 + 0.15, cfg.carriles[c].z1 - 0.15, s % 2 ? '#a89f8d' : '#b3aa98');
      }
      muroL(M, 'z', cfg.carriles[c].z0, cfg.carriles[c].z1, cima(c), y, yt, COLOR.escalera, COLOR.escalera);
      letreroL(M, [{ t: 'ESCALERAS', tam: 60 }, { t: g + 1 < n ? `al piso ${g + 2}` : 'al mirador', tam: 38, peso: 'normal' }], 3, 0.9, (cfg.escX0 + cfg.escX1) / 2, y + 3.6, cfg.carriles[0].z0 - 0.17, '-tz');
    }
    if (g > 0) { const c = carrilDe(g - 1); muroL(M, 'z', cfg.carriles[c].z0, cfg.carriles[c].z1, pie(c), y, y + ALTO_BARANDA, COLOR.escalera, COLOR.escalera); }
    const piso = e.pisos[g];
    letreroL(M, g < n ? [{ t: `PISO ${g + 1}`, tam: 70, color: '#e8a33d' }, { t: (piso && piso.nombre) || '', tam: 36, envolver: true }, { t: `↑ entrada por el ${referencia}`, tam: 30, peso: 'normal' }]
                      : [{ t: 'MIRADOR', tam: 70, color: '#e8a33d' }, { t: 'vista de todos los pisos', tam: 36, peso: 'normal' }],
      5.6, 1.9, 0, y + 4.6, 0.17, '+tz');
  }
  cajaL(M, cfg.x0, cfg.x1, n * H + H - LOSA, n * H + H, 0, F, fach);
  if (cfg.asc) {
    const A = cfg.asc, cabina = new THREE.Group();
    const cab = (x0, x1, y0, y1, z0, z1, m) => malla(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, cabina);
    cab(A.x0 + 0.2, A.x1 - 0.2, -0.14, 0.04, A.z0 + 0.2, A.z1 - 0.2, '#6d727a');
    cab(A.x0 + 0.2, A.x1 - 0.2, 3.0, 3.1, A.z0 + 0.2, A.z1 - 0.2, mat('#fff6e0', { brillo: 0.8 }));
    cab(A.x0 + 0.2, A.x0 + 0.3, 0.9, 1.0, A.z0 + 0.4, A.z1 - 0.4, mat('#c9ccd1', { metal: true }));
    cabina.position.set(M.O.x, 0, M.O.z); cabina.rotation.y = -a; escena.add(cabina);
    t.cabina = cabina;
  }
  // pasillos hasta cada piso y hasta el mirador
  for (let g = 0; g < n; g++) pasillo(M, g * H, e.R[g], e.Rext);
  pasillo(M, n * H, e.Rext, e.Rext);
  e.torres.push(t);
  return t;
}
// Pasillo recto desde la torre hasta la puerta de un nivel de radio R.
function pasillo(M, y, R, Rext) {
  const w = PUERTA + 0.15, z0 = Math.sqrt(R * R - w * w) - 0.2 - (Rext + 0.5), z1 = 0.15;
  cajaL(M, -w - 0.15, -w + 0.15, y, y + ALTO_PUERTA, z0, z1, COLOR.pasillo, true);
  cajaL(M, w - 0.15, w + 0.15, y, y + ALTO_PUERTA, z0, z1, COLOR.pasillo, true);
  cajaL(M, -w, w, y - LOSA, y + 0.005, z0, z1, COLOR.suelo);
  cajaL(M, -w - 0.15, w + 0.15, y + ALTO_PUERTA, y + ALTO_PUERTA + 0.3, z0, z1, '#9b9283');
}
