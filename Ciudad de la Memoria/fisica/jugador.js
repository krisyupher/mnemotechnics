// Ciudad de la Memoria · Jugador, suelo y colisiones.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Jugador, suelo y colisiones ─────────────────────────
const jugador = { x: 0, z: -4.5, y: 0, suelo: 0, vy: 0, enSuelo: true, yaw: 0, pitch: 0, agacha: 0, golpe: 0, paso: 0, aterriza: 0 };

function edificioEn(x, z) {
  for (const e of edificios) {
    for (const t of e.torres) {
      const l = t.M.aLocal(x, z);
      if (l.x >= t.cfg.x0 && l.x <= t.cfg.x1 && l.tz >= 0 && l.tz <= t.cfg.fondo) return { e, torre: t, lx: l.x, tz: l.tz };
    }
    const dx = x - e.bx, dz = z - e.bz, r = Math.hypot(dx, dz);
    if (r <= e.Rext + 0.6) return { e, torre: null, r, a: anguloDe(dx, dz) };
  }
  return null;
}
const enRect = (lx, lz, r) => !!r && lx >= r.x0 && lx <= r.x1 && lz >= r.z0 && lz <= r.z1;
const nivelDe = (e, y) => clamp(Math.round(y / H), 0, e.n);
const enAscensor = d => !!(d && d.torre && enRect(d.lx, d.tz, d.torre.cfg.asc));

function alturaSuelo(x, z, y) {
  const d = edificioEn(x, z);
  if (!d) return 0;
  const e = d.e, t = d.torre;
  if (t) {
    const c = t.cfg;
    if (enRect(d.lx, d.tz, c.asc)) return t.cabinaY;
    if (d.lx >= c.escX0 && d.lx <= c.escX1) {
      for (let k = 0; k < 2; k++) {
        if (d.tz < c.carriles[k].z0 || d.tz > c.carriles[k].z1) continue;
        const f = k === 0 ? (d.lx - c.escX0) / (c.escX1 - c.escX0) : (c.escX1 - d.lx) / (c.escX1 - c.escX0);
        let mejor = null, dif = Infinity;
        for (let g = k; g < e.n; g += 2) { const h = g * H + f * H, dd = Math.abs(h - y); if (dd < dif) { dif = dd; mejor = h; } }
        if (mejor !== null && dif < 1.5) return mejor;
      }
    }
  }
  return nivelDe(e, y) * H;
}
// ¿Choca un cuerpo de radio «radio» parado en «suelo»? Lo que mide menos de PASO se pisa.
function choca(x, z, suelo, radio = RADIO, alto = ALTO_CUERPO) {
  for (const c of colisiones) {
    if (c.y1 <= suelo + PASO || c.y0 >= suelo + alto) continue;
    if (c.tipo === 'caja') {
      const px = clamp(x, c.x0, c.x1), pz = clamp(z, c.z0, c.z1), dx = x - px, dz = z - pz;
      if (dx * dx + dz * dz < radio * radio) return true;
    } else if (c.tipo === 'arco') {
      const dx = x - c.cx, dz = z - c.cz, d = Math.hypot(dx, dz);
      if (Math.abs(d - c.r) >= radio + c.g / 2) continue;
      if (c.completo) return true;
      const rel = ((anguloDe(dx, dz) - c.a0) % TAU + TAU) % TAU;
      if (rel <= c.a1 - c.a0) return true;
    } else if (c.tipo === 'seg') {
      const vx = c.bx - c.ax, vz = c.bz - c.az, t = clamp(((x - c.ax) * vx + (z - c.az) * vz) / (vx * vx + vz * vz), 0, 1);
      if (Math.hypot(x - (c.ax + vx * t), z - (c.az + vz * t)) < radio + c.g / 2) return true;
    } else if (c.tipo === 'punto') {
      if (Math.hypot(x - c.x, z - c.z) < radio + c.r) return true;
    }
  }
  return false;
}
