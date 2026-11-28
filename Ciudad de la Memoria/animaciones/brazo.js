// Ciudad de la Memoria · Brazo y golpes.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Brazo y golpes ─────────────────────────
const brazo = new THREE.Group(); brazo.scale.setScalar(0.8); camara.add(brazo);
const matBrazo = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, depthTest: false });
{
  const manga = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.5, 14), matBrazo('#3d5a80')); manga.rotation.x = Math.PI / 2; manga.position.z = 0.04; manga.renderOrder = 999; brazo.add(manga);
  const puno = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), matBrazo('#e0b48f')); puno.scale.set(1, 0.9, 1.15); puno.position.z = -0.25; puno.renderOrder = 1000; brazo.add(puno);
  const pulgar = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), matBrazo('#d9a882')); pulgar.position.set(-0.07, 0.03, -0.24); pulgar.renderOrder = 1000; brazo.add(pulgar);
}
let audio = null;
function sonido(frec = 150, dur = 0.18) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(frec, t); o.frequency.exponentialRampToValueAtTime(frec * 0.4, t + dur);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (_) { /* sin sonido */ }
}
function golpear() {
  if (jugador.golpe > 0) return;
  jugador.golpe = 0.28;
  const cp = Math.cos(jugador.pitch), f = new THREE.Vector3(-Math.sin(jugador.yaw) * cp, Math.sin(jugador.pitch), -Math.cos(jugador.yaw) * cp);
  const ojo = camara.position;
  let acerto = false;
  for (const o of objetos) {
    if (!o.cuerpo) continue;
    const p = o.cuerpo.position, d = new THREE.Vector3(p.x - ojo.x, p.y - ojo.y, p.z - ojo.z), dist = d.length();
    if (dist < 2.6 && d.normalize().dot(f) > 0.7) {
      const fuerza = (o.tipo === 'caja' ? 5 : 7) / Math.max(0.6, dist * 0.6);
      empujarObjeto(o, f.x * fuerza, 3 + Math.max(0, f.y) * 5, f.z * fuerza);
      acerto = true;
    }
  }
  for (const o of obras) {
    const d = new THREE.Vector3(o.x - ojo.x, o.y + 0.7 - ojo.y, o.z - ojo.z), dist = d.length();
    if (dist < 2.8 && d.normalize().dot(f) > 0.6) { o.vel += 5; acerto = true; }
  }
  sonido(acerto ? 170 : 420, acerto ? 0.2 : 0.06);
}
