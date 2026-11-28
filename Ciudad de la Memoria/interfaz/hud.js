// Ciudad de la Memoria · Lugar, avisos y tarjeta del elemento cercano.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── HUD ─────────────────────────
const elLugar = document.getElementById('lugar'), elAviso = document.getElementById('aviso'), elTarjeta = document.getElementById('tarjeta');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let ultimoLugar = '', ultimoAviso = '', ultimoPunto = null;

function textoLugar(d) {
  if (!d) {
    const cerca = edificios.find(e => Math.hypot(jugador.x - e.bx, jugador.z - e.bz) < e.alcance);
    return cerca && jugador.z < CALLE_Z - 1 ? `<b>${esc(cerca.nombre)}</b> · jardín` : `<b>${esc(datos.nombre || 'Ciudad')}</b> · la calle`;
  }
  const e = d.e, g = nivelDe(e, jugador.y);
  let t = `<b>${esc(e.nombre)}</b> · `;
  if (d.torre) {
    t += `${d.torre.nombre} · ${g === e.n ? 'mirador' : 'piso ' + (g + 1)}`;
    if (enRect(d.lx, d.tz, d.torre.cfg.asc)) return t + ' · ascensor';
    if (d.lx >= d.torre.cfg.escX0 && d.lx <= d.torre.cfg.escX1 && d.tz >= d.torre.cfg.carriles[0].z0) return t + ' · escaleras';
    return t;
  }
  if (g === e.n) return t + 'mirador';
  const piso = e.pisos[g];
  t += `piso ${g + 1}${piso && piso.nombre ? ' — ' + esc(piso.nombre) : ''}`;
  if (d.r > e.R[g]) return t + ' · pasillo';
  const s = d.a / PASO_ANG, k = Math.floor((((s - 0.5) % RANURAS) + RANURAS) % RANURAS / 7);
  const z = piso && piso.zonas && piso.zonas[k];
  return t + (z ? ` · <b style="color:${esc(z.color || '#fff')}">${esc(z.nombre || 'Zona ' + (k + 1))}</b>` : ` · zona ${k + 1} vacía`);
}
function tarjetaDe(p) {
  if (p.tipo === 'enlace') {
    const en = p.en, img = imagenDe(en);
    return `<div class="cabeza"><div class="simbolo" style="background:#e9d9a8;color:#3a2a10;font-size:18px">∞</div>
      <div><div class="nombre">Enlace ${esc((en.elementos || []).join(' · '))}</div></div></div>
      ${img ? `<img src="${esc(img)}" alt="">` : ''}<div>${esc(en.texto || '')}</div>`;
  }
  const el = p.el, color = el.color || (p.zona && p.zona.color) || '#999', img = imagenDe(el);
  const notas = el.notas || {};
  const filas = [['Episódica', notas.episodica], ['Emocional', notas.emocional], ['Instrumental', notas.instrumental]].filter(([, v]) => v);
  const datosExtra = [el.sombra && `Sombra ${esc(el.sombra)}`, el.tematica && esc(el.tematica), el.animal && `animal: ${esc(el.animal)}`].filter(Boolean).join(' · ');
  return `<div class="cabeza"><div class="simbolo" style="background:${esc(color)};color:${textoSobre(color)}">${esc(el.simbolo || '?')}</div>
    <div><div class="nombre">${esc(el.numero)}. ${esc(el.nombre || '')}</div><div class="dato">${datosExtra}</div></div></div>
    ${img ? `<img src="${esc(img)}" alt="">` : ''}
    <div>${el.objeto ? esc(el.objeto) : '<span class="vacio">Sin descripción todavía.</span>'}</div>
    <div class="notas">${filas.length ? filas.map(([n, v]) => `<p><b>${n}:</b> ${esc(v)}</p>`).join('') : '<p class="vacio">Sin notas (episódica, emocional, instrumental).</p>'}</div>`;
}
function actualizarHud(d) {
  const lugar = textoLugar(d);
  if (lugar !== ultimoLugar) { elLugar.innerHTML = lugar; ultimoLugar = lugar; }
  let aviso = '';
  if (enAscensor(d)) {
    aviso = d.torre.objetivo !== null ? `Ascensor en marcha hacia ${d.torre.objetivo === d.e.n ? 'el mirador' : 'el piso ' + (d.torre.objetivo + 1)}…`
      : `Ascensor: teclas 1–${Math.min(9, d.e.n + 1)} (${d.e.n + 1} = mirador) · R sube · F baja`;
  } else if (!activo() && portada.hidden && !modoLibre) aviso = 'Haz clic para mirar con el ratón';
  if (aviso !== ultimoAviso) { elAviso.textContent = aviso; ultimoAviso = aviso; }
  let punto = null;
  if (d && !d.torre) {
    let mejor = 3.2;
    for (const p of d.e.puntos) {
      if (Math.abs(p.y - jugador.suelo) > 1) continue;
      const dist = Math.hypot(p.x - jugador.x, p.z - jugador.z);
      if (dist < mejor) { mejor = dist; punto = p; }
    }
  }
  if (punto !== ultimoPunto) { elTarjeta.innerHTML = punto ? tarjetaDe(punto) : ''; ultimoPunto = punto; }
}
