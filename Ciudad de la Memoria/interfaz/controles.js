// Ciudad de la Memoria · Controles: teclado, ratón, portada y destinos.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Controles ─────────────────────────
const lienzo = render.domElement, portada = document.getElementById('portada');
let bloqueado = false, modoLibre = false, arrastrando = false;
const teclas = new Set();
const activo = () => portada.hidden && (bloqueado || modoLibre);

function entrar() {
  portada.hidden = true;
  if (modoLibre) return;
  try { const r = lienzo.requestPointerLock(); if (r && r.catch) r.catch(() => { modoLibre = true; }); }
  catch (_) { modoLibre = true; }
}
document.getElementById('entrar').onclick = entrar;
lienzo.addEventListener('click', () => { if (portada.hidden && !bloqueado && !modoLibre) entrar(); });
document.addEventListener('pointerlockchange', () => {
  bloqueado = document.pointerLockElement === lienzo;
  if (!bloqueado && !modoLibre) portada.hidden = false;
});
document.addEventListener('pointerlockerror', () => { modoLibre = true; });
function girar(dx, dy) {
  jugador.yaw -= dx * 0.0022;
  jugador.pitch = clamp(jugador.pitch - dy * 0.0022, -1.5, 1.45);
}
document.addEventListener('mousemove', ev => {
  if (bloqueado) girar(ev.movementX, ev.movementY);
  else if (modoLibre && arrastrando) girar(ev.movementX, ev.movementY);
});
lienzo.addEventListener('mousedown', ev => { if (bloqueado && ev.button === 0) golpear(); else arrastrando = true; });
addEventListener('mouseup', () => { arrastrando = false; });
addEventListener('blur', () => teclas.clear());
addEventListener('keydown', ev => {
  teclas.add(ev.code);
  if (ev.code === 'Space') ev.preventDefault();
  if (ev.code === 'Escape' && modoLibre) portada.hidden = !portada.hidden;
  if (!activo()) return;
  if (ev.code === 'KeyE' && !ev.repeat) golpear();
  const d = edificioEn(jugador.x, jugador.z);
  if (ev.code === 'Space' && !ev.repeat && jugador.enSuelo && jugador.agacha < 0.5 && !enAscensor(d)) { jugador.vy = 6.2; jugador.enSuelo = false; }
  if (enAscensor(d) && d.torre.objetivo === null) {
    const actual = nivelDe(d.e, jugador.y);
    let meta = null;
    const m = ev.code.match(/^(Digit|Numpad)([1-9])$/);
    if (m) meta = Number(m[2]) - 1;
    if (ev.code === 'KeyR') meta = actual + 1;
    if (ev.code === 'KeyF') meta = actual - 1;
    if (meta !== null) { meta = clamp(meta, 0, d.e.n); if (meta !== actual) d.torre.objetivo = meta; }
  }
});
addEventListener('keyup', ev => teclas.delete(ev.code));

function irA(e, g) {
  const r = g < e.n ? e.R[g] - 6.2 : e.R[e.n - 1] + ANCHO_MIRADOR / 2;
  Object.assign(jugador, { x: e.bx, z: e.bz + r, y: g * H, suelo: g * H, vy: 0, enSuelo: true, yaw: 0, pitch: g < e.n ? 0 : -0.35 });
}
function prepararPortada() {
  const contenedor = document.getElementById('destinos');
  const boton = (texto, accion) => { const b = document.createElement('button'); b.textContent = texto; b.onclick = () => { accion(); entrar(); }; contenedor.appendChild(b); };
  boton('La calle', () => Object.assign(jugador, { x: 0, z: -4.5, y: 0, suelo: 0, vy: 0, enSuelo: true, yaw: 0, pitch: 0 }));
  for (const e of edificios) {
    for (let g = 0; g < e.n; g++) boton(`${e.nombre} · piso ${g + 1}`, () => irA(e, g));
    boton(`${e.nombre} · mirador`, () => irA(e, e.n));
    boton(`${e.nombre} · jardín`, () => { const p = pol(e, 3 * Math.PI / 4, e.Rext + 4); Object.assign(jugador, { x: p.x, z: p.z, y: 0, suelo: 0, vy: 0, enSuelo: true, yaw: -3 * Math.PI / 4 + Math.PI, pitch: 0.1 }); });
  }
  document.getElementById('titulo').textContent = datos.nombre || 'Ciudad de la Memoria';
  document.title = datos.nombre || 'Ciudad de la Memoria';
  const creditos = creditosModelos();
  if (creditos.length) document.getElementById('creditos').textContent = 'Modelos 3D usados con permiso de sus autores:\n' + creditos.join('\n');
}
