// Ciudad de la Memoria · Medidas del edificio y utilidades comunes.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Medidas ─────────────────────────
// Cada edificio es un anfiteatro circular visto desde arriba como el círculo del método:
// 28 posiciones en el sentido del reloj, el 28 en la entrada (hacia la calle, +z),
// el 7 a la izquierda (−x), el 14 al fondo (−z) y el 21 a la derecha (+x).
// El piso 1 es un disco a ras de suelo; cada piso siguiente es un anillo 6 m más alto y
// 7 m más ancho, con baranda en su borde interior para ver los pisos de abajo.
// En cada referencia (7, 14, 21, 28) hay una torre por fuera con escaleras; en cada piso un
// pasillo recto lleva de la torre a esa referencia, que tiene su cuadro encima de la puerta.
const TAU = Math.PI * 2;
const H = 6, LOSA = 0.3;
const RADIO = 0.35, ALTO_CUERPO = 1.75, OJOS = 1.65, PASO = 0.45, GRAVEDAD = 18;
const RANURAS = 28, PASO_ANG = TAU / RANURAS;
const R_PISO1 = 18, ANCHO_ANILLO = 7, ANCHO_MIRADOR = 3.5;
const PROF_NICHO = 3.4, ALTO_NICHO = 3.5, NICHO_MEDIO = 1.3;   // medio ancho del nicho, en posiciones
const PUERTA = 2, ALTO_PUERTA = 3.5, ALTO_BARANDA = 2.6;        // la baranda frena hasta 2,6 m: no se salta
const CALLE_Z = -18;
// Torres (coordenadas locales: x a lo ancho, tz desde la pared que toca el edificio hacia afuera)
const TORRES = {
  entrada: { x0: -16, x1: 16, fondo: 14, asc: { x0: -16, x1: -10, z0: 8, z1: 14 }, escX0: 4, escX1: 14,
             carriles: [{ z0: 8, z1: 11 }, { z0: 11, z1: 14 }], puertaFrente: true },
  lado:    { x0: -8, x1: 8, fondo: 11, asc: null, escX0: -5, escX1: 5,
             carriles: [{ z0: 5, z1: 8 }, { z0: 8, z1: 11 }], puertaLado: [1, 4], vidrio: true }
};
const COLOR = { vestibulo: '#ece6d8', suelo: '#a3967f', losa: '#a3967f', hueco: '#8d939b', escalera: '#b9b2a3',
                marmol: '#ece8e0', marmolOscuro: '#cbc3b4', sinZona: '#d9d4c7', marco: '#4a3726', pasillo: '#cfc6b4' };

const carrilDe = g => g % 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const anguloDe = (dx, dz) => ((Math.atan2(-dx, dz) % TAU) + TAU) % TAU;   // 0 = +z (entrada), crece hacia −x
const anguloRanura = s => s * PASO_ANG;
const haciaCentro = a => Math.PI - a;
function pol(e, a, r) { return { x: e.bx - r * Math.sin(a), z: e.bz + r * Math.cos(a) }; }
// Dentro de una zona de 7: 1-3 nicho A, 4-6 nicho B, el 7 es la referencia del lado.
function ranuraDe(k, i) { return 7 * k + i + 1; }
function centroNicho(k, i) { return i < 3 ? 7 * k + 2 : i < 6 ? 7 * k + 5 : null; }
function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
