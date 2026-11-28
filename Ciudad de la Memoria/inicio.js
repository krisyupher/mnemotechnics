// Ciudad de la Memoria · Arranque: arma la ciudad con los datos ya cargados y empieza el bucle.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Edificios ─────────────────────────
const datos = window.CIUDAD;
const listaEdificios = Array.isArray(datos.edificios) ? datos.edificios : [];
if (!listaEdificios.length) avisos.push('La ciudad no tiene edificios: agrega uno en «edificios».');
const edificios = [];
{
  let x = 0, anterior = null;
  listaEdificios.forEach((ed, i) => {
    const pisos = Array.isArray(ed.pisos) ? ed.pisos : [];
    const n = Math.max(1, pisos.length);
    const R = Array.from({ length: n }, (_, k) => R_PISO1 + ANCHO_ANILLO * k);
    const Rext = R[n - 1] + ANCHO_MIRADOR;
    const alcance = Rext + 55;   // edificio, torres y jardín
    if (anterior) x += anterior.alcance + alcance;
    const bz = CALLE_Z - TORRES.entrada.fondo - 0.5 - Rext;
    const e = { datos: ed, nombre: ed.nombre || `Edificio ${i + 1}`, i, bx: x, bz, n, R, Rext, alcance, pisos, torres: [], puntos: [] };
    construirEdificio(e);
    edificios.push(e);
    anterior = e;
  });
}

construirCalle();
prepararPortada();
iniciarFisica();   // después de armar todo: copia los muros ya creados al mundo físico
requestAnimationFrame(bucle);

if (avisos.length) { document.getElementById('avisos').textContent = 'Revisa los datos:\n' + avisos.join('\n'); console.warn(avisos.join('\n')); }
window.ciudad = { jugador, edificios, irA, avisos, objetos, golpear };
