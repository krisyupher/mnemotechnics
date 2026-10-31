// Sincroniza los círculos del libro a partir de su fuente: un archivo .json por círculo en
//   Gran Atanor/Círculos del Libro/             (una tabla por círculo: Díada, Tríada, ...)
//   Gran Atanor/Círculos del Libro/Combinados/  (varias tablas concéntricas, como las ilustraciones)
// 1. Copia todos los círculos dentro de Atanor.html (entre /*INICIO-CIRCULOS-LIBRO*/ y /*FIN-CIRCULOS-LIBRO*/),
//    para que el selector «Círculos del Libro» funcione sin servidor en cualquier navegador.
// 2. Crea junto a cada .json una copia .html de Atanor que se abre con ese círculo ya centrado,
//    y borra las copias .html que ya no tienen su .json.
// 3. Genera una imagen SVG de cada tabla en la bóveda de Obsidian (MetodoIcaro/Círculos/)
//    y borra las imágenes que ya no corresponden a ninguna tabla.
// 4. Genera las notas de Obsidian: Tablas/ (se reescriben siempre) y, en cada nota de Sombras/,
//    solo la parte entre %% auto-inicio %% y %% auto-fin %%. Obsidian no lleva combinados.
//    La descripción de cada sombra es tuya: si falta la nota, se crea con «Descripción pendiente».
//    Cada sombra se define en el .json de su tabla: anillos[0].items = [{ nota, orientacion }].
// Uso (desde la carpeta MetodoIcaro):  node herramientas/sincronizar-circulos.js
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const CARPETA = path.join(RAIZ, 'Gran Atanor', 'Círculos del Libro');
const ATANOR = path.join(RAIZ, 'Gran Atanor', 'Atanor.html');
const DESTINO_SVG = path.join(RAIZ, 'MetodoIcaro', 'Círculos');

const GRUPOS = [
    // Tablas sueltas: ordenadas por número de sombras
    { nombre: 'Tablas', carpeta: CARPETA, orden: c => c.anillos[0].sombras.length },
    // Combinados: ordenados por la tabla más pequeña que contienen
    { nombre: 'Combinados', carpeta: path.join(CARPETA, 'Combinados'), orden: c => Math.min(...c.anillos.map(a => a.sombras.length)) }
];

function nombreBase(circulo) {
    return circulo.nombre.replace(/[\\/:*?"<>|]/g, '');
}

// ---------- Leer las carpetas ----------
const circulos = [];     // en el orden en que aparecen en el selector
const salidasHTML = [];  // { circulo, carpeta }
GRUPOS.forEach(grupo => {
    if (!fs.existsSync(grupo.carpeta)) return;
    const delGrupo = [];
    fs.readdirSync(grupo.carpeta).filter(f => f.toLowerCase().endsWith('.json')).forEach(f => {
        const doc = JSON.parse(fs.readFileSync(path.join(grupo.carpeta, f), 'utf8'));
        if (doc.formato !== 'atanor-circulos' || !Array.isArray(doc.circulos)) {
            throw new Error(`${f} no tiene el formato "atanor-circulos"`);
        }
        doc.circulos.forEach(c => delGrupo.push({ ...c, grupo: grupo.nombre }));
    });
    delGrupo.sort((a, b) => grupo.orden(a) - grupo.orden(b) || a.nombre.localeCompare(b.nombre, 'es'));
    delGrupo.forEach(c => { circulos.push(c); salidasHTML.push({ circulo: c, carpeta: grupo.carpeta }); });

    // Borrar copias .html que ya no tienen su .json
    fs.readdirSync(grupo.carpeta).filter(f => f.toLowerCase().endsWith('.html')).forEach(f => {
        if (!fs.existsSync(path.join(grupo.carpeta, f.replace(/\.html$/i, '.json')))) {
            fs.unlinkSync(path.join(grupo.carpeta, f));
            console.log('Borrada copia sin .json:', f);
        }
    });
});

// Los anillos de los combinados llevan el nombre de su tabla, para que Atanor los agregue al Módulo de Tablas
const tablaPorSombras = new Map(circulos.filter(c => c.grupo === 'Tablas').map(t => [JSON.stringify(t.anillos[0].sombras), t.nombre]));
circulos.filter(c => c.grupo === 'Combinados').forEach(c => c.anillos.forEach(a => {
    const nombre = tablaPorSombras.get(JSON.stringify(a.sombras));
    if (nombre && !a.nombre) a.nombre = nombre;
}));

// ---------- 1. Atanor.html ----------
let html = fs.readFileSync(ATANOR, 'utf8');
const marcas = /(\/\*INICIO-CIRCULOS-LIBRO\*\/)[\s\S]*?(\/\*FIN-CIRCULOS-LIBRO\*\/)/;
if (!marcas.test(html)) throw new Error('No se encontraron las marcas de CIRCULOS_LIBRO en Atanor.html');
const salto = html.includes('\r\n') ? '\r\n' : '\n';
const datos = JSON.stringify(circulos, null, 4).replace(/\n/g, salto);
html = html.replace(marcas, (_, ini, fin) => ini + datos + fin);
fs.writeFileSync(ATANOR, html, 'utf8');
console.log(`Atanor.html: ${circulos.length} círculos del libro`);

// ---------- 2. Copia .html por círculo ----------
// Mismo código que Atanor; el estado embebido (state-data) trae solo ese círculo y pide encuadrarlo.
function escaparHTML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
salidasHTML.forEach(({ circulo, carpeta }) => {
    const estado = { circulos: [], formas: [], trazos: [], dibujosLibres: [], plantillas: [circulo], encuadrar: true };
    const b64 = Buffer.from(JSON.stringify(estado), 'utf8').toString('base64');
    const copia = html
        .replace(/(<script id="state-data" type="application\/json">)[\s\S]*?(<\/script>)/, (_, ini, fin) => ini + b64 + fin)
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escaparHTML(circulo.nombre)} - Atanor</title>`);
    const archivo = path.join(carpeta, nombreBase(circulo) + '.html');
    fs.writeFileSync(archivo, copia, 'utf8');
    console.log('HTML:', path.relative(RAIZ, archivo));
});

// ---------- 3. SVG para Obsidian ----------
const FONDO = '#0a0a0a', LINEA = '#666666', TEXTO = '#e0e0e0';
const FUENTE_TEXTO = "'Palatino Linotype', 'Book Antiqua', Palatino, 'Segoe UI Symbol', 'Noto Sans Symbols', serif";

function escaparXML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Igual que en Atanor: solo se ve lo que va antes de ':'
function textoVisible(sombra) {
    return sombra.split(':')[0].trim();
}

function circuloASVG(circulo) {
    const radioMax = Math.max(...circulo.anillos.map(a => a.radio));
    // El texto radial sobresale del círculo: necesita más margen
    const margen = circulo.textoRadial ? 200 : 75, tam = (radioMax + margen) * 2, centro = tam / 2;
    const partes = [];
    partes.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}">`);
    partes.push(`<rect width="${tam}" height="${tam}" rx="24" fill="${FONDO}"/>`);
    partes.push(`<circle cx="${centro}" cy="${centro}" r="35" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`);

    circulo.anillos.forEach(anillo => {
        partes.push(`<circle cx="${centro}" cy="${centro}" r="${anillo.radio}" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`);
    });

    // Mismo tamaño relativo que en Atanor (tamanoFuente 18 = 22 en el SVG)
    const tamTexto = Math.round(22 * (circulo.tamanoFuente || 18) / 18);
    circulo.anillos.forEach(anillo => {
        const n = anillo.sombras.length;
        const inicio = (anillo.anguloInicial || 0) * Math.PI / 180;
        anillo.sombras.forEach((sombra, i) => {
            const angulo = inicio + (i * 2 * Math.PI / n) - Math.PI / 2;
            const x = centro + Math.cos(angulo) * anillo.radio;
            const y = centro + Math.sin(angulo) * anillo.radio;
            // Igual que anguloTexto() en Atanor: radial (volteado a la izquierda), derecho o tangente
            const rad = circulo.textoRadial ? (Math.cos(angulo) < 0 ? angulo + Math.PI : angulo) : circulo.textoRecto ? 0 : angulo + Math.PI / 2;
            const giro = rad === 0 ? '' : ` transform="rotate(${(rad * 180 / Math.PI).toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})"`;
            partes.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${giro} font-family="${FUENTE_TEXTO}" font-size="${tamTexto}" font-weight="bold" fill="${TEXTO}" stroke="${FONDO}" stroke-width="8" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="central">${escaparXML(textoVisible(sombra))}</text>`);
        });
    });

    partes.push('</svg>');
    return partes.join('\n') + '\n';
}

fs.mkdirSync(DESTINO_SVG, { recursive: true });
const svgCreados = new Set();
const tablasSueltas = circulos.filter(c => c.grupo === 'Tablas');
tablasSueltas.forEach(circulo => {
    const nombre = nombreBase(circulo) + '.svg';
    fs.writeFileSync(path.join(DESTINO_SVG, nombre), circuloASVG(circulo), 'utf8');
    svgCreados.add(nombre);
    console.log('SVG:', path.join('MetodoIcaro', 'Círculos', nombre));
});
// Borrar imágenes que ya no corresponden a ninguna tabla
fs.readdirSync(DESTINO_SVG).filter(f => f.toLowerCase().endsWith('.svg') && !svgCreados.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DESTINO_SVG, f));
    console.log('Borrada imagen sin tabla:', f);
});

// ---------- 4. Notas de Obsidian: solo tablas y sus sombras ----------
const BOVEDA = path.join(RAIZ, 'MetodoIcaro');
const DIR_TABLAS = path.join(BOVEDA, 'Tablas');
const DIR_SOMBRAS = path.join(BOVEDA, 'Sombras');
const LIBRO = 'Libro - El Método Ícaro';
const AVISO = '%% Nota generada por herramientas/sincronizar-circulos.js: los cambios aquí se pierden al sincronizar. %%';

const enlace = n => `[[${n}]]`;
// Si la sombra visible es «símbolo + nombre» (🐉 Dragón), en las notas basta el símbolo
function soloSimbolo(visible, nota) {
    const v = visible.trim(), nombre = nota.replace(/ \(constelación\)$/, '');
    return v.endsWith(' ' + nombre) ? v.slice(0, -nombre.length).trim() : v;
}
const celda = s => s.replace(/\|/g, '\\|');
function enlaceAtanor(circulo) {
    const salida = salidasHTML.find(s => s.circulo === circulo);
    const ruta = path.join(salida.carpeta, nombreBase(circulo) + '.html').replace(/\\/g, '/');
    return `[🌀 Abrir en Atanor para girarlo](${encodeURI('file:///' + ruta).replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
}

// Sombras de cada tabla
const apariciones = new Map();   // nota → [{ tabla, posicion, total, simbolo, significado, orientacion }]
tablasSueltas.forEach(t => {
    const anillo = t.anillos[0];
    (anillo.items || []).forEach((item, i) => {
        const partes = anillo.sombras[i].split(':');
        if (!apariciones.has(item.nota)) apariciones.set(item.nota, []);
        apariciones.get(item.nota).push({
            tabla: t.nombre, posicion: i + 1, total: anillo.sombras.length, orientacion: item.orientacion,
            simbolo: soloSimbolo(partes[0], item.nota), significado: partes.length > 1 ? partes.slice(1).join(':').trim() : ''
        });
    });
});

// 4a. Tablas/ (se reescriben siempre)
fs.mkdirSync(DIR_TABLAS, { recursive: true });
const notasTablas = new Set();
tablasSueltas.filter(t => t.anillos[0].items).forEach(t => {
    const anillo = t.anillos[0];
    const filas = anillo.items.map((item, i) => {
        const partes = anillo.sombras[i].split(':');
        const significado = partes.length > 1 ? partes.slice(1).join(':').trim() : '';
        return `| ${i + 1} | ${celda(soloSimbolo(partes[0], item.nota))} | ${enlace(item.nota)} | ${item.orientacion} | ${celda(significado)} |`;
    });
    fs.writeFileSync(path.join(DIR_TABLAS, t.nombre + '.md'), [
        '---', 'tags: [tabla]', `sombras: ${anillo.sombras.length}`, '---', AVISO, `# ${t.nombre}`, '',
        (!t.fuente || t.fuente.startsWith('El Método Ícaro')
            ? `Tabla de **${anillo.sombras.length} sombras** del libro ${enlace(LIBRO)}.`
            : `Tabla de **${anillo.sombras.length} sombras** para usar con el ${enlace(LIBRO)}.`) + (t.fuente ? ` Fuente: ${t.fuente}.` : ''), '',
        enlaceAtanor(t), '',
        `![[${nombreBase(t)}.svg|${anillo.sombras.length > 30 ? 720 : 360}]]`, '',
        '## Sombras', 'En el orden del círculo: la primera y las demás en sentido horario.', '',
        '| # | Símbolo | Sombra | Orientación | Significado |', '|---|---|---|---|---|', ...filas, ''
    ].join('\n'), 'utf8');
    notasTablas.add(t.nombre + '.md');
});
fs.readdirSync(DIR_TABLAS).filter(f => f.endsWith('.md') && !notasTablas.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DIR_TABLAS, f));
    console.log('Borrada nota de tabla sin círculo:', f);
});

// 4b. Sombras/: solo la parte automática (la descripción es del usuario)
fs.mkdirSync(DIR_SOMBRAS, { recursive: true });
const AUTO = /%% auto-inicio[^%]*%%[\s\S]*?%% auto-fin %%/;
for (const [nota, datos] of apariciones) {
    const archivo = path.join(DIR_SOMBRAS, nota + '.md');
    const auto = [
        '%% auto-inicio: lo de abajo lo genera sincronizar-circulos.js %%',
        '## En el Método Ícaro',
        ...datos.map(d => `- Sombra ${d.posicion} de ${d.total} de ${d.tabla.endsWith('s') ? 'las' : 'la'} ${enlace(d.tabla)} · ${d.simbolo} · hacia el ${d.orientacion.toLowerCase()}` + (d.significado ? ` · ${d.significado}` : '')),
        '%% auto-fin %%'
    ].join('\n');
    let texto = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8')
        : `---\ntags: [sombra]\n---\n# ${nota}\n\nDescripción pendiente.\n\n%% auto-inicio %%\n%% auto-fin %%\n`;
    texto = AUTO.test(texto) ? texto.replace(AUTO, () => auto) : texto.trimEnd() + '\n\n' + auto + '\n';
    fs.writeFileSync(archivo, texto, 'utf8');
}
console.log(`Obsidian: ${notasTablas.size} tablas, ${apariciones.size} sombras`);
