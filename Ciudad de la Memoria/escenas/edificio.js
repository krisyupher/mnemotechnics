// Ciudad de la Memoria · Pisos, nichos, pedestales, barandas y mirador.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Edificios ─────────────────────────

function construirEdificio(e) {
  const fach = e.datos.color || '#c9b18a';
  const { n, Rext } = e;
  for (let g = 0; g < n; g++) construirPiso(e, g);
  construirMirador(e, fach);
  construirTorre(e, 0, TORRES.entrada, 'torre de entrada', 28, fach);
  construirTorre(e, Math.PI / 2, TORRES.lado, 'torre de la izquierda', 7, fach);
  construirTorre(e, Math.PI, TORRES.lado, 'torre del fondo', 14, fach);
  construirTorre(e, 3 * Math.PI / 2, TORRES.lado, 'torre de la derecha', 21, fach);
  // Fachada: cilindro con la tabla periódica, abierto donde entra cada pasillo
  const tabla = texturaTablaPeriodica(fach), alto = n * H, da = (PUERTA + 0.3) / Rext;
  for (let j = 0; j < 4; j++) {
    const a0 = j * Math.PI / 2 + da, a1 = (j + 1) * Math.PI / 2 - da, largo = (a1 - a0) * Rext;
    const tex = tabla.clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, Math.round(largo / (alto * 1.78))), 1);
    arco(e.bx, e.bz, Rext + 0.15, a0, a1, 0, alto, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }), false);
    for (let g = 1; g <= n; g++) arco(e.bx, e.bz, Rext + 0.25, a0, a1, g * H - 0.3, g * H, mat('#8f7a5c', { doble: true }), false);
  }
  construirAtomo(e);
  construirJardin(e);
}

function construirPiso(e, g) {
  const y = g * H, R = e.R[g], Rin = g === 0 ? 0 : e.R[g - 1];
  const piso = e.pisos[g] || { nombre: '(piso sin datos)', zonas: [] };
  const zonas = Array.isArray(piso.zonas) ? piso.zonas : [];
  if (zonas.length > 4) avisos.push(`«${e.nombre}», piso ${g + 1}: tiene ${zonas.length} zonas; solo se dibujan 4.`);
  const zc = [0, 1, 2, 3].map(k => (zonas[k] && zonas[k].color) || COLOR.sinZona);

  disco(e.bx, y, e.bz, Rin, R, g === 0 ? COLOR.suelo : COLOR.losa);
  for (let k = 0; k < 4; k++) {
    arcoConPuerta(e.bx, e.bz, R - 0.15, anguloRanura(7 * k + 0.5), anguloRanura(7 * k + 7.5), y, y + H, mat(zc[k], { doble: true }), anguloRanura(7 * k + 7));
  }
  if (g > 0) baranda(e, Rin, y);

  const marcas = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) {
    const z = zonas[k], el = z && Array.isArray(z.elementos) ? z.elementos[i] : null;
    marcas.push(el ? { ranura: ranuraDe(k, i), numero: el.numero, letra: String(el.sombra || '').split('-').pop(), color: z.color || '#ffffff' }
                   : { ranura: ranuraDe(k, i), numero: ranuraDe(k, i), letra: '', color: '#8d8d95', gris: true });
  }
  if (g === 0) pintarCirculo(e, y, Math.min(11, R - PROF_NICHO - 3), marcas, true);
  else pintarCirculo(e, y, Rin + 2.2, marcas, false);

  const numeros = new Map();
  for (let k = 0; k < 4; k++) {
    const z = zonas[k];
    if (!z) continue;
    for (const c of [7 * k + 2, 7 * k + 5]) for (const s of [c - NICHO_MEDIO, c + NICHO_MEDIO]) {
      muroRadial(e, anguloRanura(s), R - PROF_NICHO, R - 0.16, y, y + ALTO_NICHO, zc[k]);
    }
    const els = Array.isArray(z.elementos) ? z.elementos : [];
    const nums = els.filter(Boolean).map(el => el.numero).filter(v => v != null);
    const rango = nums.length ? `${Math.min(...nums)} – ${Math.max(...nums)}` : `posiciones ${7 * k + 1} – ${7 * k + 7}`;
    const ps = pol(e, anguloRanura(7 * k + 3.5), R - 0.2);
    letrero([{ t: `ZONA ${k + 1}  ·  ${rango}`, tam: 56, color: textoSobre(zc[k]) }, { t: z.nombre || '', tam: 36, peso: 'normal', color: textoSobre(zc[k]) }],
      3.6, 1.0, ps.x, y + 4.75, ps.z, haciaCentro(anguloRanura(7 * k + 3.5)), { fondo: zc[k] });
    if (els.length > 7) avisos.push(`«${e.nombre}», piso ${g + 1}, zona ${k + 1}: tiene ${els.length} elementos; solo caben 7.`);
    for (let i = 0; i < 7; i++) {
      const el = els[i] || null;
      if (el) numeros.set(el.numero, { k, i });
      construirPedestal(e, g, ranuraDe(k, i), el, z);
    }
  }
  for (const en of (Array.isArray(piso.enlaces) ? piso.enlaces : [])) {
    const nums = Array.isArray(en.elementos) ? en.elementos : [];
    const sitios = nums.map(v => numeros.get(v)).filter(Boolean);
    if (!sitios.length) { avisos.push(`Enlace ${nums.join('-')}: no encuentro sus elementos en el piso ${g + 1}.`); continue; }
    const ultimo = sitios[sitios.length - 1];
    const mismoNicho = sitios.every(s => s.k === ultimo.k && centroNicho(s.k, s.i) !== null && centroNicho(s.k, s.i) === centroNicho(ultimo.k, ultimo.i));
    const ranura = mismoNicho ? centroNicho(ultimo.k, ultimo.i) : ranuraDe(ultimo.k, ultimo.i);
    const a = anguloRanura(ranura), p = pol(e, a, R - 0.2);
    cuadro(p.x, y + 4.75, p.z, haciaCentro(a), 1.5, 2.0, [
      { t: 'ENLACE', tam: 60, color: '#3a2a10' }, { t: nums.join(' · '), tam: 120, color: '#3a2a10' },
      { t: en.texto || '', tam: 34, peso: 'normal', color: '#3a2a10', envolver: true }
    ], '#e9d9a8', imagenDe(en, true), '#b08d2e');
    const pm = pol(e, a, R - PROF_NICHO - 0.6);
    e.puntos.push({ tipo: 'enlace', x: pm.x, z: pm.z, y, en, g });
  }
}

function baranda(e, r, y) {
  malla(new THREE.CylinderGeometry(r, r, 1.0, 180, 1, true), VIDRIO, e.bx, y + 0.5, e.bz);
  const pasamanos = malla(new THREE.TorusGeometry(r, 0.05, 8, 180), mat('#8b8f96', { metal: true }), e.bx, y + 1.05, e.bz);
  pasamanos.rotation.x = Math.PI / 2;
  colisiones.push({ tipo: 'arco', cx: e.bx, cz: e.bz, r, g: 0.2, a0: 0, a1: TAU, y0: y, y1: y + ALTO_BARANDA, completo: true });
}

function pintarCirculo(e, y, rTexto, marcas, conFondo) {
  const rDisco = rTexto + 1.6, px = 2048, s = px / (2 * rDisco), c0 = px / 2;
  const lz = document.createElement('canvas'); lz.width = lz.height = px;
  const c = lz.getContext('2d');
  const anillo = (r, color, ancho) => { c.beginPath(); c.arc(c0, c0, r * s, 0, TAU); c.strokeStyle = color; c.lineWidth = ancho; c.stroke(); };
  if (conFondo) {
    c.fillStyle = '#1d1e22'; c.beginPath(); c.arc(c0, c0, rDisco * s, 0, TAU); c.fill();
    const rm = (rTexto - 1.2) * s;
    c.fillStyle = '#5c5d63'; c.beginPath(); c.arc(c0, c0, rm, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(210,210,220,.35)'; c.lineWidth = 2;
    for (let i = 0; i < 56; i++) for (let j = i + 7; j < 56; j += 9) {
      const a1 = i / 56 * TAU, a2 = j / 56 * TAU;
      c.beginPath(); c.moveTo(c0 + Math.cos(a1) * rm, c0 + Math.sin(a1) * rm); c.lineTo(c0 + Math.cos(a2) * rm, c0 + Math.sin(a2) * rm); c.stroke();
    }
    for (let r = rm; r > 10; r -= rm / 9) { c.beginPath(); c.arc(c0, c0, r, 0, TAU); c.stroke(); }
  } else {
    c.fillStyle = 'rgba(29,30,34,.92)';
    c.beginPath(); c.arc(c0, c0, (rTexto + 1.5) * s, 0, TAU); c.arc(c0, c0, (rTexto - 0.75) * s, 0, TAU, true); c.fill();
  }
  anillo(rTexto - 0.7, '#9a9aa2', 4); anillo(rTexto + 0.55, '#9a9aa2', 3); anillo(rTexto + 1.5, '#9a9aa2', 4);
  for (let i = 0; i < RANURAS; i++) {
    const a = anguloRanura(i + 0.5);
    c.beginPath(); c.moveTo(c0 - Math.sin(a) * (rTexto - 0.7) * s, c0 + Math.cos(a) * (rTexto - 0.7) * s);
    c.lineTo(c0 - Math.sin(a) * (rTexto + 1.5) * s, c0 + Math.cos(a) * (rTexto + 1.5) * s); c.strokeStyle = '#6d6d75'; c.lineWidth = 3; c.stroke();
  }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const m of marcas) {
    const a = anguloRanura(m.ranura);
    for (const [txt, r, color] of [[String(m.numero), rTexto - 0.08, m.gris ? '#8d8d95' : '#ffffff'], [m.letra, rTexto + 1.03, m.color]]) {
      if (!txt) continue;
      c.save(); c.translate(c0 - Math.sin(a) * r * s, c0 + Math.cos(a) * r * s); c.rotate(a + Math.PI);
      c.font = `bold ${Math.round(0.62 * s)}px Georgia, serif`; c.fillStyle = color; c.fillText(txt, 0, 0); c.restore();
    }
  }
  const tex = new THREE.CanvasTexture(lz); tex.anisotropy = maxAniso; tex.colorSpace = THREE.SRGBColorSpace;
  return disco(e.bx, y + 0.012, e.bz, 0, rDisco, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.3 }));
}

// Pedestal con su cuadro. Sin elemento queda vacío, con el número de la posición.
function construirPedestal(e, g, ranura, el, zona) {
  const a = anguloRanura(ranura), referencia = ranura % 7 === 0;
  const R = e.R[g], y = g * H, rot = haciaCentro(a);
  const p = pol(e, a, R - (referencia ? 4.6 : 2.0));
  const color = (el && el.color) || zona.color || '#999999';
  const grupo = new THREE.Group(); grupo.position.set(p.x, y, p.z); grupo.rotation.y = rot; escena.add(grupo);
  const bloque = (w, h0, h1, material) => malla(new THREE.BoxGeometry(w, h1 - h0, w), material, 0, (h0 + h1) / 2, 0, grupo);
  bloque(1.4, 0, 0.12, COLOR.marmolOscuro); bloque(1.2, 0.12, 0.95, COLOR.marmol); bloque(1.36, 0.95, 1.05, COLOR.marmolOscuro);
  colisiones.push({ tipo: 'punto', x: p.x, z: p.z, r: 0.75, y0: y, y1: y + 1.05 });
  const pc = pol(e, a, R - 0.2), yCuadro = y + (referencia ? 4.75 : 2.35);

  if (!el) {
    const placa = planoTexto([{ t: String(ranura), tam: 110, color: '#c9c3b6' }, { t: 'vacío', tam: 52, peso: 'normal', color: '#9c968a' }], 1.1, 0.78, { px: 420, fondo: 'rgba(30,30,34,.9)', radio: 10 });
    placa.position.set(0, 0.53, 0.61); grupo.add(placa);
    cuadro(pc.x, yCuadro, pc.z, rot, 1.6, 2.13, [{ t: String(ranura), tam: 170, color: '#c4bcac' }, { t: 'por llenar', tam: 56, peso: 'normal', color: '#b0a898' }], '#f3efe6', null, '#8a7a66');
    return;
  }
  const nombre = el.nombre || '(sin nombre)', simbolo = el.simbolo || '?', numero = el.numero ?? '?';
  const placa = planoTexto([{ t: String(numero), tam: 62, color }, { t: simbolo, tam: 100 }, { t: nombre, tam: 52, peso: 'normal' }],
    1.1, 0.78, { px: 420, fondo: 'rgba(30,30,34,.9)', radio: 10 });
  placa.position.set(0, 0.53, 0.61); grupo.add(placa);

  const piezas = Array.isArray(el.escena) ? el.escena : [];
  if (piezas.length) {
    const obra = new THREE.Group();
    for (const pz of piezas) { const o = construirPieza(pz, color); if (o) obra.add(o); }
    obra.rotation.order = 'YXZ'; obra.position.set(p.x, y + 1.05, p.z); obra.rotation.y = rot; escena.add(obra);
    obras.push({ grupo: obra, x: p.x, y: y + 1.05, z: p.z, ang: 0, vel: 0 });
    etiquetaFlotante([{ t: `${simbolo} · ${nombre}`, tam: 64 }], 1.7, 0.42, p.x, y + 3.15, p.z);
  } else {
    etiquetaFlotante([{ t: `${simbolo} · ${nombre}`, tam: 64 }, { t: 'escena por construir', tam: 40, peso: 'normal', color: '#c9c3b6' }], 1.8, 0.62, p.x, y + 1.75, p.z);
  }
  const tc = textoSobre(color);
  cuadro(pc.x, yCuadro, pc.z, rot, 1.6, 2.13, [
    { t: String(numero), tam: 70, color: tc }, { t: simbolo, tam: 200, color: tc }, { t: nombre, tam: 72, color: tc },
    { t: el.tematica || '', tam: 44, peso: 'normal', color: tc, envolver: true },
    { t: el.animal ? `Animal: ${el.animal}` : '', tam: 40, peso: 'normal', color: tc }
  ], color, imagenDe(el, true));
  e.puntos.push({ tipo: 'elemento', x: p.x, z: p.z, y, el, zona, g });
}

function construirMirador(e, fach) {
  const y = e.n * H, Rin = e.R[e.n - 1], da = PUERTA / e.Rext;
  disco(e.bx, y, e.bz, Rin, e.Rext, '#b7ae9c');
  baranda(e, Rin, y);
  for (let j = 0; j < 4; j++) arco(e.bx, e.bz, e.Rext, j * Math.PI / 2 + da, (j + 1) * Math.PI / 2 - da, y, y + 1.1, mat(fach, { doble: true }), true, 0.3, y + ALTO_BARANDA);
}
