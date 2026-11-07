// Sincroniza los círculos a partir de su fuente, un archivo .json por círculo en
//   Gran Atanor/Círculos/             (una categoría por círculo: Tria Prima, Constelaciones, Caballeros del Zodiaco...)
//   Gran Atanor/Círculos/Combinados/  (varias categorías en anillos concéntricos)
// Todas las categorías se tratan igual, vengan de donde vengan.
// Un anillo de un combinado es una referencia { categoria, radio, anguloInicial? } a una categoría.
// 1. Copia todos los círculos dentro de Atanor.html (entre /*INICIO-CIRCULOS-LIBRO*/ y /*FIN-CIRCULOS-LIBRO*/),
//    para que el selector «Círculos» funcione sin servidor en cualquier navegador.
// 2. Crea junto a cada .json una copia .html de Atanor que se abre con ese círculo ya centrado,
//    y borra las copias .html que ya no tienen su .json.
// 3. Genera una imagen SVG de cada categoría en la bóveda de Obsidian (MetodoIcaro/Círculos/)
//    y borra las imágenes que ya no corresponden a ninguna categoría.
// 4. Genera las notas de Obsidian: Categorías/ e Índice (se reescriben siempre) y, en cada nota de
//    Sombras/, solo la parte entre %% auto-inicio %% y %% auto-fin %%. Obsidian no lleva combinados.
//    La descripción de cada sombra es tuya: si falta la nota, se crea con «Descripción pendiente».
//    Cada sombra se define en el .json de su categoría: anillos[0].items = [{ nota, orientacion } | null].
// 5. Las alineaciones astrales (Gran Atanor/Alineaciones/*.json, una idea por archivo) también se copian en
//    Atanor (ALINEACIONES) y cada una tiene su nota en Ideas/, que se reescribe siempre.
// Uso (desde la carpeta MetodoIcaro):  node herramientas/sincronizar-circulos.js
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const CARPETA = path.join(RAIZ, 'Gran Atanor', 'Círculos');
const COMBINADOS = path.join(CARPETA, 'Combinados');
const { construirAtanor } = require('./construir-atanor.js');
const DATOS_JS = path.join(RAIZ, 'Gran Atanor', 'src', 'datos-circulos.js');
const DESTINO_SVG = path.join(RAIZ, 'MetodoIcaro', 'Círculos');

function nombreBase(circulo) {
    return circulo.nombre.replace(/[\\/:*?"<>|]/g, '');
}
const esImagen = s => typeof s === 'string' && (s.startsWith('data:image') || s.startsWith('idb://'));
// La tabla es el número de sombras (Díada, Tríada...); la categoría, lo que contiene (Tria Prima, Musas...).
// Mismos nombres que NOMBRES_TABLAS en Atanor.html.
const NOMBRES_TABLAS = {
    1: 'Mónada', 2: 'Díada', 3: 'Tríada', 4: 'Tétrada', 5: 'Péntada', 6: 'Héxada', 7: 'Hebdómada', 8: 'Ogdóada',
    9: 'Enéada', 10: 'Década', 12: 'Dodécada', 22: 'Icosíada', 28: 'Icosióctada', 88: 'Octacontaóctada'
};
const nombreTabla = n => NOMBRES_TABLAS[n] || `Tabla de ${n}`;

function leerCarpeta(carpeta, grupo) {
    if (!fs.existsSync(carpeta)) return [];
    // Borrar copias .html que ya no tienen su .json
    fs.readdirSync(carpeta).filter(f => f.toLowerCase().endsWith('.html')).forEach(f => {
        if (!fs.existsSync(path.join(carpeta, f.replace(/\.html$/i, '.json')))) {
            fs.unlinkSync(path.join(carpeta, f));
            console.log('Borrada copia sin .json:', f);
        }
    });
    const lista = [];
    fs.readdirSync(carpeta).filter(f => f.toLowerCase().endsWith('.json')).forEach(f => {
        const doc = JSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8'));
        if (doc.formato !== 'atanor-circulos' || !Array.isArray(doc.circulos)) {
            throw new Error(`${f} no tiene el formato "atanor-circulos"`);
        }
        doc.circulos.forEach(c => lista.push({ ...c, grupo, carpeta }));
    });
    return lista;
}

// ---------- Leer las carpetas ----------
// Categorías: agrupadas en el selector de Atanor por su tabla, ordenadas por número de sombras y luego por nombre
const categorias = leerCarpeta(CARPETA, '')
    .map(c => { const n = c.anillos[0].sombras.length; return { ...c, grupo: `${nombreTabla(n)} (${n})` }; })
    .sort((a, b) => a.anillos[0].sombras.length - b.anillos[0].sombras.length || a.nombre.localeCompare(b.nombre, 'es'));
const porNombre = new Map(categorias.map(c => [c.nombre, c]));

// Combinados: cada referencia toma las sombras y el giro de su categoría
const combinados = leerCarpeta(COMBINADOS, 'Combinados').map(c => ({
    ...c,
    anillos: c.anillos.map(a => {
        if (!a.categoria) return a;
        const cat = porNombre.get(a.categoria);
        if (!cat) throw new Error(`${c.nombre}: no existe la categoría «${a.categoria}»`);
        const base = cat.anillos[0];
        return { nombre: cat.nombre, nombresAnteriores: cat.nombresAnteriores, radio: a.radio, anguloInicial: a.anguloInicial ?? base.anguloInicial, sombras: base.sombras };
    })
})).sort((a, b) => Math.min(...a.anillos.map(x => x.sombras.length)) - Math.min(...b.anillos.map(x => x.sombras.length))
    || a.nombre.localeCompare(b.nombre, 'es'));

// Lo que va a Atanor (sin la carpeta de origen)
const circulos = [...categorias, ...combinados];
const paraAtanor = c => { const { carpeta, ...resto } = c; return resto; };

// Alineaciones astrales: { formato: "atanor-alineacion", idea, eje, circulos: [{ categoria, sombra, tomado }], imagen, reflexiones }
const CARPETA_ALINEACIONES = path.join(RAIZ, 'Gran Atanor', 'Alineaciones');
const alineaciones = !fs.existsSync(CARPETA_ALINEACIONES) ? [] : fs.readdirSync(CARPETA_ALINEACIONES)
    .filter(f => f.toLowerCase().endsWith('.json')).map(f => {
        const doc = JSON.parse(fs.readFileSync(path.join(CARPETA_ALINEACIONES, f), 'utf8'));
        if (doc.formato !== 'atanor-alineacion' || !Array.isArray(doc.circulos)) throw new Error(`${f} no tiene el formato "atanor-alineacion"`);
        doc.circulos.forEach(c => { if (!porNombre.has(c.categoria)) throw new Error(`${f}: no existe la categoría «${c.categoria}»`); });
        return doc;
    }).sort((a, b) => a.idea.localeCompare(b.idea, 'es'));

// ---------- 1. Atanor.html ----------
const salto = '\n';
const datos = JSON.stringify(circulos.map(paraAtanor), null, 4).replace(/\n/g, salto);
// La fuente de los datos es src/datos-circulos.js; Atanor.html se construye desde src/
fs.mkdirSync(path.dirname(DATOS_JS), { recursive: true });
fs.writeFileSync(DATOS_JS, `// Generado por herramientas/sincronizar-circulos.js: no editar a mano.${salto}const CIRCULOS_LIBRO = ${datos};${salto}`
    + `const ALINEACIONES = ${JSON.stringify(alineaciones, null, 4)};${salto}`, 'utf8');
const html = construirAtanor();
console.log(`Atanor.html: ${categorias.length} categorías, ${combinados.length} combinados y ${alineaciones.length} alineaciones`);

// ---------- 2. Copia .html por círculo ----------
// Mismo código que Atanor; el estado embebido (state-data) trae solo ese círculo y pide encuadrarlo.
function escaparHTML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
circulos.forEach(circulo => {
    const estado = { circulos: [], formas: [], trazos: [], dibujosLibres: [], plantillas: [paraAtanor(circulo)], encuadrar: true };
    const b64 = Buffer.from(JSON.stringify(estado), 'utf8').toString('base64');
    const copia = html
        .replace(/(<script id="state-data" type="application\/json">)[\s\S]*?(<\/script>)/, (_, ini, fin) => ini + b64 + fin)
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escaparHTML(circulo.nombre)} - Atanor</title>`);
    const archivo = path.join(circulo.carpeta, nombreBase(circulo) + '.html');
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
        // Las imágenes ocupan el 80 % del espacio de su posición en el anillo
        const ladoImagen = Math.min(120, 0.8 * 2 * Math.PI * anillo.radio / n);
        anillo.sombras.forEach((sombra, i) => {
            const angulo = inicio + (i * 2 * Math.PI / n) - Math.PI / 2;
            const x = centro + Math.cos(angulo) * anillo.radio;
            const y = centro + Math.sin(angulo) * anillo.radio;
            if (esImagen(sombra)) {
                if (sombra.startsWith('data:image')) {
                    partes.push(`<image href="${sombra}" x="${(x - ladoImagen / 2).toFixed(1)}" y="${(y - ladoImagen / 2).toFixed(1)}" width="${ladoImagen.toFixed(1)}" height="${ladoImagen.toFixed(1)}"/>`);
                }
                return;
            }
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
categorias.forEach(circulo => {
    const nombre = nombreBase(circulo) + '.svg';
    fs.writeFileSync(path.join(DESTINO_SVG, nombre), circuloASVG(circulo), 'utf8');
    svgCreados.add(nombre);
    console.log('SVG:', path.join('MetodoIcaro', 'Círculos', nombre));
});
// Borrar imágenes que ya no corresponden a ninguna categoría
fs.readdirSync(DESTINO_SVG).filter(f => f.toLowerCase().endsWith('.svg') && !svgCreados.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DESTINO_SVG, f));
    console.log('Borrada imagen sin categoría:', f);
});

// ---------- 4. Notas de Obsidian: categorías y sus sombras ----------
const BOVEDA = path.join(RAIZ, 'MetodoIcaro');
const DIR_CATEGORIAS = path.join(BOVEDA, 'Categorías');
const DIR_SOMBRAS = path.join(BOVEDA, 'Sombras');
const INDICE = 'Índice';
const AVISO = '%% Nota generada por herramientas/sincronizar-circulos.js: los cambios aquí se pierden al sincronizar. %%';

const enlace = n => `[[${n}]]`;
// Si la sombra visible es «símbolo + nombre» (🐉 Dragón), en las notas basta el símbolo
function soloSimbolo(visible, nota) {
    const v = visible.trim(), nombre = nota ? nota.replace(/ \(constelación\)$/, '') : '';
    return nombre && v.endsWith(' ' + nombre) ? v.slice(0, -nombre.length).trim() : v;
}
const celda = s => s.replace(/\|/g, '\\|');
function enlaceAtanor(circulo) {
    const ruta = path.join(circulo.carpeta, nombreBase(circulo) + '.html').replace(/\\/g, '/');
    return `[🌀 Abrir en Atanor para girarlo](${encodeURI('file:///' + ruta).replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
}
// Símbolo y significado de una sombra; las imágenes se muestran como imagen en la nota
// y su significado, si lo tienen, va en item.significado
function partesDeSombra(sombra, item, enTabla) {
    const nota = item && item.nota;
    if (esImagen(sombra)) {
        return { simbolo: enTabla && sombra.startsWith('data:image') ? `![\\|48](${sombra})` : '🖼️', significado: (item && item.significado) || '' };
    }
    const partes = sombra.split(':');
    return { simbolo: soloSimbolo(partes[0], nota), significado: partes.length > 1 ? partes.slice(1).join(':').trim() : '' };
}

// Sombras de cada categoría
const apariciones = new Map();   // nota → [{ categoria, posicion, total, simbolo, significado, orientacion }]
categorias.forEach(cat => {
    const anillo = cat.anillos[0];
    (anillo.items || []).forEach((item, i) => {
        if (!item) return;
        if (!apariciones.has(item.nota)) apariciones.set(item.nota, []);
        apariciones.get(item.nota).push({
            categoria: cat.nombre, posicion: i + 1, total: anillo.sombras.length, orientacion: item.orientacion,
            ...partesDeSombra(anillo.sombras[i], item, false)
        });
    });
});

// 4a. Categorías/ (se reescriben siempre)
fs.mkdirSync(DIR_CATEGORIAS, { recursive: true });
const notasCategorias = new Set();
categorias.forEach(cat => {
    const anillo = cat.anillos[0];
    const n = anillo.sombras.length;
    const filas = anillo.sombras.map((sombra, i) => {
        const item = anillo.items ? anillo.items[i] : null;
        const { simbolo, significado } = partesDeSombra(sombra, item, true);
        return `| ${i + 1} | ${esImagen(sombra) ? simbolo : celda(simbolo)} | ${item ? enlace(item.nota) : '?'} | ${item ? item.orientacion : ''} | ${celda(significado)} |`;
    });
    fs.writeFileSync(path.join(DIR_CATEGORIAS, cat.nombre + '.md'), [
        '---', 'tags: [categoría]', `sombras: ${n}`, '---', AVISO, `# ${cat.nombre}`, '',
        `Categoría de la **${nombreTabla(n)}**, la tabla de ${n} sombras (${enlace(INDICE)}).` + (cat.fuente ? ` Fuente: ${cat.fuente}.` : ''), '',
        enlaceAtanor(cat), '',
        `![[${nombreBase(cat)}.svg|${n > 30 ? 720 : 360}]]`, '',
        '## Sombras', 'En el orden del círculo: la primera y las demás en sentido horario.', '',
        '| # | Símbolo | Sombra | Orientación | Significado |', '|---|---|---|---|---|', ...filas, ''
    ].join('\n'), 'utf8');
    notasCategorias.add(cat.nombre + '.md');
});
fs.readdirSync(DIR_CATEGORIAS).filter(f => f.endsWith('.md') && !notasCategorias.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DIR_CATEGORIAS, f));
    console.log('Borrada nota de categoría sin círculo:', f);
});

// 4b. Índice: categorías agrupadas por tabla (número de sombras), como el Módulo de Tablas de Atanor
const tamanos = [...new Set(categorias.map(c => c.anillos[0].sombras.length))];
fs.writeFileSync(path.join(BOVEDA, INDICE + '.md'), [
    '---', 'tags: [índice]', '---', AVISO, `# ${INDICE}`, '',
    'Todas las categorías, agrupadas por tabla (número de sombras) como en el Módulo de Tablas de Atanor.', '',
    ...tamanos.flatMap(t => [`## ${nombreTabla(t)} · ${t} sombras`, ...categorias.filter(c => c.anillos[0].sombras.length === t).map(c => `- ${enlace(c.nombre)}`), '']),
    ...(alineaciones.length ? ['## Ideas', 'Imágenes formadas por alineación astral.', '', ...alineaciones.map(a => `- ${enlace(a.idea)}`), ''] : [])
].join('\n'), 'utf8');

// 4c. Sombras/: solo la parte automática (la descripción es del usuario)
fs.mkdirSync(DIR_SOMBRAS, { recursive: true });
const AUTO = /%% auto-inicio[^%]*%%[\s\S]*?%% auto-fin %%/;
for (const [nota, datos] of apariciones) {
    const archivo = path.join(DIR_SOMBRAS, nota + '.md');
    const auto = [
        '%% auto-inicio: lo de abajo lo genera sincronizar-circulos.js %%',
        '## En el Método Ícaro',
        ...datos.map(d => `- Posición ${d.posicion} de ${d.total} en ${enlace(d.categoria)} · ${d.simbolo} · hacia el ${d.orientacion.toLowerCase()}` + (d.significado ? ` · ${d.significado}` : '')),
        '%% auto-fin %%'
    ].join('\n');
    let texto = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8')
        : `---\ntags: [sombra]\n---\n# ${nota}\n\nDescripción pendiente.\n\n%% auto-inicio %%\n%% auto-fin %%\n`;
    texto = AUTO.test(texto) ? texto.replace(AUTO, () => auto) : texto.trimEnd() + '\n\n' + auto + '\n';
    fs.writeFileSync(archivo, texto, 'utf8');
}

// 4d. Ideas/: una nota por alineación astral (se reescriben siempre)
const DIR_IDEAS = path.join(BOVEDA, 'Ideas');
const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
const rumbo = g => RUMBOS[Math.round((((g % 360) + 360) % 360) / 45) % 8];
const enlaceSombra = s => apariciones.has(s) ? enlace(s) : s;
const cita = texto => texto.split('\n').map(l => '> ' + l).join('\n');
fs.mkdirSync(DIR_IDEAS, { recursive: true });
const notasIdeas = new Set();
alineaciones.forEach(al => {
    if (porNombre.has(al.idea) || apariciones.has(al.idea)) {
        console.warn(`Aviso: la idea «${al.idea}» se llama igual que una categoría o una sombra y sus enlaces se confunden en Obsidian.`);
    }
    const filas = al.circulos.map(c => {
        const n = porNombre.get(c.categoria).anillos[0].sombras.length;
        return `| ${nombreTabla(n)} | ${enlace(c.categoria)} | ${c.sombra ? enlaceSombra(c.sombra) : '—'} | ${celda((c.tomado || []).join('; '))} |`;
    });
    const reflexiones = (al.reflexiones || []).flatMap(r => [
        `### Hacia el ${rumbo(r.grados)} (${r.grados}°)`,
        ...r.sombras.map(s => `- ${enlace(s.categoria)} · ${enlaceSombra(s.sombra)}`), '',
        r.sintesis ? cita(r.sintesis) : '_Síntesis pendiente._', ''
    ]);
    const archivo = nombreBase({ nombre: al.idea }) + '.md';
    fs.writeFileSync(path.join(DIR_IDEAS, archivo), [
        '---', 'tags: [idea]', '---', AVISO, `# ${al.idea}`, '',
        `Imagen formada por alineación astral (${enlace(INDICE)}): una sombra de cada círculo, alineadas hacia el **${rumbo(al.eje)}**.`
        + ' Para girarla, ábrela en Atanor desde «☉ Alineación Astral» → «Ideas guardadas».', '',
        '## Sombras alineadas', '| Tabla | Categoría | Sombra | Lo tomado |', '|---|---|---|---|', ...filas, '',
        '## Imagen', al.imagen ? cita(al.imagen) : '_Imagen pendiente._', '',
        ...(reflexiones.length ? ['## Reflexión astral', ...reflexiones] : [])
    ].join('\n'), 'utf8');
    notasIdeas.add(archivo);
});
fs.readdirSync(DIR_IDEAS).filter(f => f.endsWith('.md') && !notasIdeas.has(f)).forEach(f => {
    fs.unlinkSync(path.join(DIR_IDEAS, f));
    console.log('Borrada nota de idea sin alineación:', f);
});
console.log(`Obsidian: ${notasCategorias.size} categorías, ${apariciones.size} sombras y ${notasIdeas.size} ideas`);
