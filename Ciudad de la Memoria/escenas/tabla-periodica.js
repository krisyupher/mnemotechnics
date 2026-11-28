// Ciudad de la Memoria · Tabla periódica pintada en la fachada.
// Script clásico (no módulo): sus declaraciones se comparten con los demás archivos. Ver docs/decisiones.md.
'use strict';

// ───────────────────────── Tabla periódica (para la fachada) ─────────────────────────
const SIMBOLOS = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
// h hidrógeno, a alcalinos, t alcalinotérreos, m transición, p bloque p, d metaloides, n no metales, x halógenos, g nobles, l lantánidos, c actínidos
const CATEGORIAS = 'hg' + 'atdnnnxg' + 'atpdnnxg' + 'at' + 'm'.repeat(10) + 'pddnxg' + 'at' + 'm'.repeat(10) + 'ppddxg'
  + 'at' + 'l'.repeat(15) + 'm'.repeat(9) + 'ppppxg' + 'at' + 'c'.repeat(15) + 'm'.repeat(9) + 'ppppxg';
const COLOR_CATEGORIA = { h: '#f5f5f5', a: '#ff7043', t: '#ffca28', m: '#f48fb1', p: '#90a4ae', d: '#4db6ac', n: '#9ccc65', x: '#4fc3f7', g: '#b388ff', l: '#ffab91', c: '#ce93d8' };
function casilla(z) {   // [fila, columna] en la tabla (filas 8.5 y 9.5 son lantánidos y actínidos)
  if (z === 1) return [1, 1]; if (z === 2) return [1, 18];
  if (z <= 4) return [2, z - 2]; if (z <= 10) return [2, z + 8];
  if (z <= 12) return [3, z - 10]; if (z <= 18) return [3, z];
  if (z <= 36) return [4, z - 18]; if (z <= 54) return [5, z - 36];
  if (z <= 56) return [6, z - 54]; if (z <= 71) return [8.6, z - 54]; if (z <= 86) return [6, z - 68];
  if (z <= 88) return [7, z - 86]; if (z <= 103) return [9.6, z - 86]; return [7, z - 100];
}
function texturaTablaPeriodica(fondo) {
  const celda = 104, ancho = 2048, alto = 1152, x0 = (ancho - 18 * celda) / 2, y0 = 40;
  const lz = document.createElement('canvas'); lz.width = ancho; lz.height = alto;
  const c = lz.getContext('2d');
  c.fillStyle = fondo; c.fillRect(0, 0, ancho, alto);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let z = 1; z <= 118; z++) {
    const [f, col] = casilla(z), x = x0 + (col - 1) * celda, y = y0 + (f - 1) * celda;
    c.fillStyle = COLOR_CATEGORIA[CATEGORIAS[z - 1]]; rectRedondo(c, x + 4, y + 4, celda - 8, celda - 8, 10); c.fill();
    c.fillStyle = '#1b1f29';
    c.font = 'bold 22px system-ui, sans-serif'; c.fillText(String(z), x + celda / 2, y + 24);
    c.font = 'bold 46px Georgia, serif'; c.fillText(SIMBOLOS[z - 1], x + celda / 2, y + 66);
  }
  const tex = new THREE.CanvasTexture(lz); tex.anisotropy = maxAniso; tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
