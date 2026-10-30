// Sincroniza los círculos del libro a partir de su fuente: un archivo .json por círculo en
//   Gran Atanor/Círculos del Libro/             (una tabla por círculo: Díada, Tríada, ...)
//   Gran Atanor/Círculos del Libro/Combinados/  (varias tablas concéntricas, como las ilustraciones)
// 1. Copia todos los círculos dentro de Atanor.html (entre /*INICIO-CIRCULOS-LIBRO*/ y /*FIN-CIRCULOS-LIBRO*/),
//    para que el selector «Círculos del Libro» funcione sin servidor en cualquier navegador.
// 2. Crea junto a cada .json una copia .html de Atanor que se abre con ese círculo ya centrado,
//    y borra las copias .html que ya no tienen su .json.
// 3. Genera una imagen SVG de cada círculo en la bóveda de Obsidian (MetodoIcaro/Círculos/)
//    y borra las imágenes que ya no corresponden a ningún círculo.
// 4. Genera las notas de Obsidian: Tablas/, Combinados/ y Orientaciones/ (se reescriben siempre) y,
//    en cada nota de Sombras/, solo la parte entre %% auto-inicio %% y %% auto-fin %%.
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
    const margen = 75, tam = (radioMax + margen) * 2, centro = tam / 2;
    const partes = [];
    partes.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}">`);
    partes.push(`<rect width="${tam}" height="${tam}" rx="24" fill="${FONDO}"/>`);
    partes.push(`<circle cx="${centro}" cy="${centro}" r="35" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`);

    circulo.anillos.forEach(anillo => {
        partes.push(`<circle cx="${centro}" cy="${centro}" r="${anillo.radio}" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`);
    });

    circulo.anillos.forEach(anillo => {
        const n = anillo.sombras.length;
        const inicio = (anillo.anguloInicial || 0) * Math.PI / 180;
        anillo.sombras.forEach((sombra, i) => {
            const angulo = inicio + (i * 2 * Math.PI / n) - Math.PI / 2;
            const x = centro + Math.cos(angulo) * anillo.radio;
            const y = centro + Math.sin(angulo) * anillo.radio;
            const giro = circulo.textoRecto ? '' : ` transform="rotate(${(angulo + Math.PI / 2) * 180 / Math.PI} ${x.toFixed(1)} ${y.toFixed(1)})"`;
            partes.push(`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"${giro} font-family="${FUENTE_TEXTO}" font-size="22" font-weight="bold" fill="${TEXTO}" stroke="${FONDO}" stroke-width="8" stroke-linejoin="round" paint-order="stroke" text-anchor="middle" dominant-baseline="central">${escaparXML(textoVisible(sombra))}</text>`);
        });
    });

    partes.push('</svg>');
    return partes.join('\n') + '\n';
}

fs.mkdirSync(DESTINO_SVG, { recursive: true });
const svgCreados = new Set();
circulos.forEach(circulo => {
    const nombre = nombreBase(circulo) + '.svg';
    fs.writeFileSync(path.join(DESTINO_SVG, nombre), circuloASVG(circulo), 'utf8');
    svgCreados.add(nombre);
    console.log('SVG:', path.join('MetodoIcaro', 'Círculos', nombre));
});
// Borrar imágenes que ya no corresponden a ningún círculo
fs.readdirSync(DESTINO_SVG).filter(f => f.toLowerCase().endsWith('.svg') && !svgCreados.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DESTINO_SVG, f));
    console.log('Borrada imagen sin círculo:', f);
});

// ---------- 4. Notas de Obsidian ----------
const BOVEDA = path.join(RAIZ, 'MetodoIcaro');
const DIR_TABLAS = path.join(BOVEDA, 'Tablas');
const DIR_COMBINADOS = path.join(BOVEDA, 'Combinados');
const DIR_ORIENTACIONES = path.join(BOVEDA, 'Orientaciones');
const DIR_SOMBRAS = path.join(BOVEDA, 'Sombras');
const ORIENTACIONES = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'];
const LIBRO = 'Libro - El Método Ícaro';
const AVISO = '%% Nota generada por herramientas/sincronizar-circulos.js: los cambios aquí se pierden al sincronizar. %%';

const enlace = n => `[[${n}]]`;
const celda = s => s.replace(/\|/g, '\\|');
function enlaceAtanor(circulo) {
    const salida = salidasHTML.find(s => s.circulo === circulo);
    const ruta = path.join(salida.carpeta, nombreBase(circulo) + '.html').replace(/\\/g, '/');
    return `[🌀 Abrir en Atanor para girarlo](${encodeURI('file:///' + ruta).replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
}
function escribirGenerada(carpeta, nombre, contenido) {
    fs.mkdirSync(carpeta, { recursive: true });
    fs.writeFileSync(path.join(carpeta, nombre + '.md'), contenido, 'utf8');
}
function limpiarCarpeta(carpeta, validos) {
    if (!fs.existsSync(carpeta)) return;
    fs.readdirSync(carpeta).filter(f => f.endsWith('.md') && !validos.has(f.slice(0, -3))).forEach(f => {
        fs.unlinkSync(path.join(carpeta, f));
        console.log('Borrada nota sin círculo:', f);
    });
}

// Tablas sueltas (las que traen items) y sus sombras
const tablas = circulos.filter(c => c.grupo === 'Tablas' && c.anillos.length === 1 && c.anillos[0].items);
const tablaDeAnillo = anillo => tablas.find(t => JSON.stringify(t.anillos[0].sombras) === JSON.stringify(anillo.sombras));
const apariciones = new Map();   // nota → [{ tabla, posicion, total, simbolo, significado, orientacion }]
const porOrientacion = new Map(ORIENTACIONES.map(o => [o, []]));   // orientación → [{ tabla, nota }]
tablas.forEach(t => {
    const anillo = t.anillos[0];
    anillo.items.forEach((item, i) => {
        const partes = anillo.sombras[i].split(':');
        const dato = {
            tabla: t.nombre, posicion: i + 1, total: anillo.sombras.length, orientacion: item.orientacion,
            simbolo: partes[0].trim(), significado: partes.length > 1 ? partes.slice(1).join(':').trim() : ''
        };
        if (!apariciones.has(item.nota)) apariciones.set(item.nota, []);
        apariciones.get(item.nota).push(dato);
        porOrientacion.get(item.orientacion).push({ tabla: t.nombre, nota: item.nota });
    });
});

// 4a. Tablas/
tablas.forEach(t => {
    const anillo = t.anillos[0];
    const combinados = circulos.filter(c => c.grupo === 'Combinados' && c.anillos.some(a => tablaDeAnillo(a) === t));
    const filas = anillo.items.map((item, i) => {
        const partes = anillo.sombras[i].split(':');
        const significado = partes.length > 1 ? partes.slice(1).join(':').trim() : '';
        return `| ${i + 1} | ${celda(partes[0].trim())} | ${enlace(item.nota)} | ${enlace(item.orientacion)} | ${celda(significado)} |`;
    });
    escribirGenerada(DIR_TABLAS, t.nombre, [
        '---', 'tags: [tabla]', `sombras: ${anillo.sombras.length}`, '---', AVISO, `# ${t.nombre}`, '',
        `Tabla de **${anillo.sombras.length} sombras** del libro ${enlace(LIBRO)}.` + (t.fuente ? ` Fuente: ${t.fuente}.` : ''), '',
        enlaceAtanor(t), '',
        `![[${nombreBase(t)}.svg|360]]`, '',
        '## Sombras', 'En el orden del círculo: la primera y las demás en sentido horario.', '',
        '| # | Símbolo | Sombra | Orientación | Significado |', '|---|---|---|---|---|', ...filas, '',
        ...(combinados.length ? ['## En los círculos combinados', ...combinados.map(c => `- ${enlace(c.nombre)}`), ''] : [])
    ].join('\n'));
});
limpiarCarpeta(DIR_TABLAS, new Set(tablas.map(t => t.nombre)));

// 4b. Combinados/: anillos y correspondencias por orientación
const combinadosConTablas = circulos.filter(c => c.grupo === 'Combinados');
combinadosConTablas.forEach(c => {
    const suyas = c.anillos.map(tablaDeAnillo);
    const conocidas = suyas.filter(Boolean);
    const filas = ORIENTACIONES.map(o => {
        const celdas = conocidas.map(t => t.anillos[0].items.filter(it => it.orientacion === o).map(it => enlace(it.nota)).join(', '));
        return celdas.some(Boolean) ? `| ${enlace(o)} | ${celdas.join(' | ')} |` : null;
    }).filter(Boolean);
    escribirGenerada(DIR_COMBINADOS, c.nombre, [
        '---', 'tags: [combinado]', '---', AVISO, `# ${c.nombre}`, '',
        `Círculo combinado del libro ${enlace(LIBRO)}.` + (c.fuente ? ` Fuente: ${c.fuente}.` : ''), '',
        enlaceAtanor(c), '',
        `![[${nombreBase(c)}.svg|560]]`, '',
        '## Anillos', 'Del centro hacia afuera: ' + suyas.map((t, i) => t ? enlace(t.nombre) : `anillo ${i + 1}`).join(' → '), '',
        '## Correspondencias por orientación',
        'Las sombras que comparten orientación quedan alineadas cuando los anillos están en su posición del libro.', '',
        `| Orientación | ${conocidas.map(t => t.nombre).join(' | ')} |`, `|---|${conocidas.map(() => '---').join('|')}|`, ...filas, ''
    ].join('\n'));
});
limpiarCarpeta(DIR_COMBINADOS, new Set(combinadosConTablas.map(c => c.nombre)));

// 4c. Orientaciones/
ORIENTACIONES.forEach(o => {
    const lista = porOrientacion.get(o);
    const filas = tablas.map(t => {
        const notas = lista.filter(x => x.tabla === t.nombre).map(x => enlace(x.nota));
        return notas.length ? `| ${enlace(t.nombre)} | ${notas.join(', ')} |` : null;
    }).filter(Boolean);
    escribirGenerada(DIR_ORIENTACIONES, o, [
        '---', 'tags: [orientación]', '---', AVISO, `# ${o}`, '',
        `Sombras del ${enlace(LIBRO)} orientadas al **${o.toLowerCase()}**.`, '',
        '| Tabla | Sombras |', '|---|---|', ...filas, ''
    ].join('\n'));
});

// 4d. Sombras/: solo la parte automática (la descripción es del usuario)
fs.mkdirSync(DIR_SOMBRAS, { recursive: true });
const AUTO = /%% auto-inicio[^%]*%%[\s\S]*?%% auto-fin %%/;
for (const [nota, datos] of apariciones) {
    const archivo = path.join(DIR_SOMBRAS, nota + '.md');
    const auto = [
        '%% auto-inicio: lo de abajo lo genera sincronizar-circulos.js %%',
        '## En el Método Ícaro',
        ...datos.map(d => `- Sombra ${d.posicion} de ${d.total} de la ${enlace(d.tabla)} · ${d.simbolo} · al ${enlace(d.orientacion)}` + (d.significado ? ` · ${d.significado}` : '')),
        '%% auto-fin %%'
    ].join('\n');
    let texto = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8')
        : `---\ntags: [sombra]\n---\n# ${nota}\n\nDescripción pendiente.\n\n%% auto-inicio %%\n%% auto-fin %%\n`;
    texto = AUTO.test(texto) ? texto.replace(AUTO, () => auto) : texto.trimEnd() + '\n\n' + auto + '\n';
    fs.writeFileSync(archivo, texto, 'utf8');
}
console.log(`Obsidian: ${tablas.length} tablas, ${combinadosConTablas.length} combinados, ${ORIENTACIONES.length} orientaciones, ${apariciones.size} sombras`);
