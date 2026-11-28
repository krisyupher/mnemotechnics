// Revisa los datos de la Ciudad de la Memoria (Gestor de datos) y cuenta las cuatro capas (Guardián).
// Uso:  node "Ciudad de la Memoria/herramientas/revisar-datos.mjs"
// Termina con código 1 si hay errores. Las capas que faltan son avisos para el usuario, no errores.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CARPETA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EMOCIONES = ['alegria', 'tristeza', 'ira', 'rabia', 'asco', 'miedo', 'sorpresa'];
const sinTildes = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Lee un archivo «NOMBRE =» + JSON y devuelve el valor.
function leerJson(ruta, prefijo, errores) {
  const rel = path.relative(CARPETA, ruta).replaceAll('\\', '/');
  if (!fs.existsSync(ruta)) { errores.push(`${rel}: no existe.`); return null; }
  const texto = fs.readFileSync(ruta, 'utf8');
  const m = texto.match(new RegExp(`^${prefijo}`, 'm'));   // al inicio de una línea (los comentarios también lo nombran)
  if (!m) { errores.push(`${rel}: falta la línea «${prefijo}».`); return null; }
  try { return JSON.parse(texto.slice(m.index + prefijo.length)); }
  catch (e) { errores.push(`${rel}: el JSON tiene un error (${e.message}).`); return null; }
}

// Las piezas que entiende la ciudad, leídas de su objeto PIEZAS.
function piezasConocidas() {
  const codigo = fs.readFileSync(path.join(CARPETA, 'escenas', 'piezas.js'), 'utf8');
  const ini = codigo.indexOf('const PIEZAS = {'), fin = codigo.indexOf('\n};', ini);
  const piezas = new Set([...codigo.slice(ini, fin).matchAll(/^ {2}(\w+)\(p, c\) \{/gm)].map(m => m[1]));
  if (piezas.size < 10) throw new Error('No pude leer la lista de piezas de escenas/piezas.js.');
  return piezas;
}
// Los movimientos que entiende la ciudad, leídos de MOVIMIENTOS (animaciones/movimientos.js).
function movimientosConocidos() {
  const codigo = fs.readFileSync(path.join(CARPETA, 'animaciones', 'movimientos.js'), 'utf8');
  const ini = codigo.indexOf('const MOVIMIENTOS = {'), fin = codigo.indexOf('\n};', ini);
  return new Set([...codigo.slice(ini, fin).matchAll(/^ {2}(\w+)\(o, base, t\)/gm)].map(m => m[1]));
}

export function revisar() {
  const errores = [], avisos = [], capas = [];
  const indice = leerJson(path.join(CARPETA, 'datos', 'indice.js'), 'INDICE_CIUDAD =', errores);
  if (!indice) return { errores, avisos, capas };

  const claves = new Set();
  for (const src of indice.imagenes || []) {
    const ruta = path.join(CARPETA, src);
    if (!fs.existsSync(ruta)) { errores.push(`${src}: está en el índice pero no existe.`); continue; }
    for (const m of fs.readFileSync(ruta, 'utf8').matchAll(/^window\.IMAGENES_CIUDAD\["([\w-]+)"\]/gm)) claves.add(m[1]);
  }
  const modelos = new Set();
  for (const src of indice.modelos || []) {
    const ruta = path.join(CARPETA, src);
    if (!fs.existsSync(ruta)) { errores.push(`${src}: está en el índice pero no existe.`); continue; }
    for (const m of fs.readFileSync(ruta, 'utf8').matchAll(/^window\.MODELOS_CIUDAD\["([\w-]+)"\]/gm)) modelos.add(m[1]);
  }
  const piezas = piezasConocidas(), movimientos = movimientosConocidos();
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

  for (const ed of indice.edificios || []) {
    const edificio = leerJson(path.join(CARPETA, 'datos', ed.carpeta, 'edificio.js'), 'CIUDAD_DATO =', errores);
    if (!edificio) continue;
    if (!edificio.nombre) errores.push(`${ed.carpeta}/edificio.js: falta «nombre».`);
    if (edificio.color && !hex(edificio.color)) errores.push(`${ed.carpeta}/edificio.js: «color» debe ser como #c9b18a.`);
    const numeros = new Map();
    (ed.pisos || []).forEach((nombrePiso, g) => {
      const donde = `${ed.carpeta}/${nombrePiso}.js`;
      const piso = leerJson(path.join(CARPETA, 'datos', ed.carpeta, `${nombrePiso}.js`), 'CIUDAD_DATO =', errores);
      if (!piso) return;
      const zonas = Array.isArray(piso.zonas) ? piso.zonas : [];
      if (!Array.isArray(piso.zonas)) errores.push(`${donde}: falta «zonas».`);
      if (zonas.length > 4) errores.push(`${donde}: tiene ${zonas.length} zonas; caben 4.`);
      const cuenta = { total: 0, semantica: [], episodica: [], emocional: [], instrumental: [], emocionRara: [] };
      const delPiso = new Set();
      zonas.forEach((z, k) => {
        if (!z) return;
        const zona = `${donde}, zona ${k + 1}`;
        if (z.color && !hex(z.color)) errores.push(`${zona}: «color» debe ser como #e8a33d.`);
        const els = Array.isArray(z.elementos) ? z.elementos : [];
        if (els.length > 7) errores.push(`${zona}: tiene ${els.length} elementos; caben 7.`);
        els.forEach((el, i) => {
          if (!el) return;
          const quien = `${zona}, posición ${7 * k + i + 1} (${el.nombre || el.numero || '?'})`;
          for (const campo of ['numero', 'nombre', 'simbolo']) if (el[campo] == null || el[campo] === '') errores.push(`${quien}: falta «${campo}».`);
          if (typeof el.numero === 'number') {
            if (numeros.has(el.numero)) errores.push(`${quien}: el número ${el.numero} ya está en ${numeros.get(el.numero)}.`);
            numeros.set(el.numero, donde); delPiso.add(el.numero);
          }
          if (el.color && !hex(el.color)) errores.push(`${quien}: «color» debe ser como #c8693a.`);
          if (el.imagen && /^[\w-]+$/.test(el.imagen) && !claves.has(el.imagen)) errores.push(`${quien}: la imagen «${el.imagen}» no está en ningún archivo de imagenes/ del índice.`);
          for (const p of Array.isArray(el.escena) ? el.escena : []) {
            if (!piezas.has(p && p.tipo)) errores.push(`${quien}: pieza desconocida «${p && p.tipo}».`);
            else if (p.tipo === 'modelo' && !modelos.has(p.nombre)) errores.push(`${quien}: el modelo «${p.nombre}» no está en ningún archivo de modelos/ del índice.`);
            if (p && p.movimiento && !movimientos.has(p.movimiento)) errores.push(`${quien}: movimiento desconocido «${p.movimiento}». Usa: ${[...movimientos].join(', ')}.`);
          }
          // Capas
          cuenta.total++;
          const n = el.notas || {};
          if (!el.objeto && !(Array.isArray(el.escena) && el.escena.length)) cuenta.semantica.push(el.numero);
          if (!n.episodica) cuenta.episodica.push(el.numero);
          if (!n.emocional) cuenta.emocional.push(el.numero);
          else if (!EMOCIONES.some(e => sinTildes(n.emocional).includes(e))) cuenta.emocionRara.push(`${el.numero} («${n.emocional}»)`);
          if (!n.instrumental) cuenta.instrumental.push(el.numero);
        });
      });
      for (const en of Array.isArray(piso.enlaces) ? piso.enlaces : []) {
        const faltan = (en.elementos || []).filter(v => !delPiso.has(v));
        if (faltan.length) errores.push(`${donde}: el enlace ${(en.elementos || []).join('-')} nombra elementos que no están en este piso: ${faltan.join(', ')}.`);
        if (en.imagen && /^[\w-]+$/.test(en.imagen) && !claves.has(en.imagen)) errores.push(`${donde}: la imagen del enlace «${en.imagen}» no está en imagenes/.`);
      }
      if (cuenta.total < 28) avisos.push(`${donde}: tiene ${cuenta.total} de 28 elementos.`);
      capas.push({ edificio: edificio.nombre, piso: g + 1, ...cuenta });
    });
  }
  return { errores, avisos, capas };
}

function lista(nums) { return nums.length ? nums.join(', ') : 'ninguno'; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { errores, avisos, capas } = revisar();
  console.log('Revisión de datos de la Ciudad de la Memoria\n');
  console.log(errores.length ? `ERRORES (${errores.length}):\n- ${errores.join('\n- ')}\n` : 'Sin errores.\n');
  if (avisos.length) console.log(`Avisos:\n- ${avisos.join('\n- ')}\n`);
  console.log('Capas (Guardián de la metodología):');
  for (const c of capas) {
    console.log(`\n${c.edificio}, piso ${c.piso} (${c.total} elementos)`);
    console.log(`  Semántica:    faltan ${c.semantica.length} → ${lista(c.semantica)}`);
    console.log(`  Episódica:    faltan ${c.episodica.length} → ${lista(c.episodica)}`);
    console.log(`  Emocional:    faltan ${c.emocional.length} → ${lista(c.emocional)}`);
    if (c.emocionRara.length) console.log(`  Emoción fuera de las seis básicas: ${c.emocionRara.join(', ')}`);
    console.log(`  Instrumental: faltan ${c.instrumental.length} → ${lista(c.instrumental)}`);
  }
  process.exitCode = errores.length ? 1 : 0;
}
