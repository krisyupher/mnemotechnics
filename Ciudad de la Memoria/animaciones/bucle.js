// Ciudad de la Memoria · Bucle de cada cuadro: movimiento, ascensor, cámara y animaciones.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Bucle ─────────────────────────
function actualizar(dt) {
  const j = jugador;
  const d = edificioEn(j.x, j.z);
  const dentroAsc = enAscensor(d);
  for (const e of edificios) for (const t of e.torres) {
    if (!t.cabina) continue;
    if (dentroAsc && d.torre === t) {
      if (t.objetivo !== null) {
        const meta = t.objetivo * H, paso = 4 * dt;
        if (Math.abs(meta - t.cabinaY) <= paso) { t.cabinaY = meta; t.objetivo = null; }
        else t.cabinaY += Math.sign(meta - t.cabinaY) * paso;
      }
    } else { t.objetivo = null; t.cabinaY = d && d.e === e ? nivelDe(e, j.suelo) * H : 0; }
    t.cabina.position.y = t.cabinaY;
  }
  const subiendo = dentroAsc && d.torre.objetivo !== null;
  // agacharse
  j.agacha += ((teclas.has('KeyC') && activo() ? 1 : 0) - j.agacha) * Math.min(1, dt * 10);
  let moviendo = false;
  if (activo() && !subiendo) {
    let f = 0, s = 0;
    if (teclas.has('KeyW') || teclas.has('ArrowUp')) f += 1;
    if (teclas.has('KeyS') || teclas.has('ArrowDown')) f -= 1;
    if (teclas.has('KeyD') || teclas.has('ArrowRight')) s += 1;
    if (teclas.has('KeyA') || teclas.has('ArrowLeft')) s -= 1;
    if (f || s) {
      moviendo = true;
      const corre = (teclas.has('ShiftLeft') || teclas.has('ShiftRight')) && j.agacha < 0.3;
      const vel = j.agacha > 0.5 ? 2.2 : corre ? 9 : 4.5;
      const v = vel * dt / Math.hypot(f, s);
      const sy = Math.sin(j.yaw), cy = Math.cos(j.yaw);
      const dx = (-sy * f + cy * s) * v, dz = (-cy * f - sy * s) * v;
      const pasos = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.1);
      for (let i = 0; i < pasos; i++) {
        if (!choca(j.x + dx / pasos, j.z, j.suelo)) j.x += dx / pasos;
        if (!choca(j.x, j.z + dz / pasos, j.suelo)) j.z += dz / pasos;
        j.suelo = alturaSuelo(j.x, j.z, j.suelo);
      }
      if (j.enSuelo) j.paso += vel * dt * 1.6;
    }
  }
  j.suelo = alturaSuelo(j.x, j.z, j.suelo);
  if (dentroAsc || j.enSuelo) { j.y = j.suelo; j.vy = 0; }
  else {
    j.vy -= GRAVEDAD * dt; j.y += j.vy * dt;
    if (j.y <= j.suelo) { j.y = j.suelo; j.vy = 0; j.enSuelo = true; j.aterriza = 1; sonido(90, 0.08); }
  }
  j.aterriza = Math.max(0, j.aterriza - dt * 5);
  j.golpe = Math.max(0, j.golpe - dt);
  const balanceo = moviendo && j.enSuelo ? Math.sin(j.paso * 2) : 0;
  const ojos = OJOS - 0.65 * j.agacha + balanceo * 0.035 - j.aterriza * 0.12;
  camara.position.set(j.x, j.y + ojos, j.z);
  camara.rotation.set(j.pitch, j.yaw, 0, 'YXZ');
  // brazo: balanceo al caminar y puñetazo
  const ext = j.golpe > 0 ? Math.sin(Math.PI * (1 - j.golpe / 0.28)) : 0;
  brazo.position.set(0.36 - ext * 0.16 + Math.cos(j.paso) * 0.012 * (moviendo ? 1 : 0), -0.36 + balanceo * 0.018 + ext * 0.08, -0.5 - ext * 0.32);
  brazo.rotation.set(ext * 0.15, ext * 0.35, 0);
  moverObjetos(dt);
  actualizarHud(edificioEn(j.x, j.z));
}
let antes = performance.now();
function bucle(ahora) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
  actualizar(dt);
  const t = ahora / 1000; for (const f of animaciones) f(t);
  render.render(escena, camara);
  requestAnimationFrame(bucle);
}
