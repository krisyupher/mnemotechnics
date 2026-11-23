// Sincroniza la bóveda de Obsidian (MetodoIcaro/) con los círculos, que se definen en
//   Gran Atanor/Círculos/             una categoría por archivo (Tria Prima, Constelaciones...)
//   Gran Atanor/Círculos/Combinados/  varias categorías en anillos concéntricos (solo en Atanor)
//   Gran Atanor/Alineaciones/         una idea por archivo (alineación astral)
// Atanor lee esos archivos él mismo (src/main.ts); este script solo genera Obsidian:
// 1. Una imagen SVG por categoría en MetodoIcaro/Círculos/ (y borra las que sobran).
// 2. Categorías/ e Índice (se reescriben siempre) y, en cada nota de Sombras/, solo la parte entre
//    %% auto-inicio %% y %% auto-fin %%. La descripción de cada sombra es tuya: si falta la nota,
//    se crea con «Descripción pendiente».
// 3. Ideas/: una nota por alineación (se reescriben siempre).
// Todas las categorías se tratan igual, vengan de donde vengan.
// Uso (desde la carpeta MetodoIcaro):  npm run sync
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    conPresentacionEmoji, construirCatalogo, esCeldaImagen, nombreTabla, revisarCatalogo,
    type Alineacion, type Anillo, type DocumentoCirculos, type Item, type Plantilla
} from '../Gran Atanor/src/core/index.ts';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETA = path.join(RAIZ, 'Gran Atanor', 'Círculos');
const BOVEDA = path.join(RAIZ, 'MetodoIcaro');
// Dirección de Atanor (npm run dev o docker compose up)
const URL_ATANOR = process.env.URL_ATANOR ?? 'http://localhost:8090/';

function leerJSON<T>(carpeta: string): [string, T][] {
    if (!fs.existsSync(carpeta)) return [];
    return fs.readdirSync(carpeta).filter(f => f.toLowerCase().endsWith('.json'))
        .map(f => [f, JSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8')) as T]);
}

const catalogo = construirCatalogo(
    leerJSON<DocumentoCirculos>(CARPETA),
    leerJSON<DocumentoCirculos>(path.join(CARPETA, 'Combinados')),
    leerJSON<Alineacion>(path.join(RAIZ, 'Gran Atanor', 'Alineaciones'))
);
const problemas = revisarCatalogo(catalogo);
if (problemas.length) {
    console.error('Hay que corregir los círculos antes de sincronizar:\n- ' + problemas.join('\n- '));
    process.exit(1);
}
const { categorias, alineaciones } = catalogo;
const porNombre = new Map(categorias.map(c => [c.nombre, c]));
const nombreBase = (nombre: string) => nombre.replace(/[\\/:*?"<>|]/g, '');

// ---------- 1. SVG de cada categoría ----------
const DESTINO_SVG = path.join(BOVEDA, 'Círculos');
const FONDO = '#0a0a0a', LINEA = '#666666', TEXTO = '#e0e0e0';
const FUENTE_TEXTO = "'Palatino Linotype', 'Book Antiqua', Palatino, 'Segoe UI Symbol', 'Noto Sans Symbols', serif";
const escaparXML = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Igual que en Atanor: solo se ve lo que va antes de ':', con los emojis en color
const textoVisible = (sombra: string) => conPresentacionEmoji(sombra.split(":")[0].trim());

function circuloASVG(circulo: Plantilla): string {
    const radioMax = Math.max(...circulo.anillos.map(a => a.radio));
    // El texto radial sobresale del círculo: necesita más margen
    const margen = circulo.textoRadial ? 200 : 75, tam = (radioMax + margen) * 2, centro = tam / 2;
    const partes = [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}">`,
        `<rect width="${tam}" height="${tam}" rx="24" fill="${FONDO}"/>`,
        `<circle cx="${centro}" cy="${centro}" r="35" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`,
        ...circulo.anillos.map(a => `<circle cx="${centro}" cy="${centro}" r="${a.radio}" fill="none" stroke="${LINEA}" stroke-width="1.5"/>`)
    ];
    // Mismo tamaño relativo que en Atanor (tamanoFuente 18 = 22 en el SVG)
    const tamTexto = Math.round(22 * (circulo.tamanoFuente || 18) / 18);
    circulo.anillos.forEach((anillo: Anillo) => {
        const n = anillo.sombras.length;
        const inicio = anillo.anguloInicial * Math.PI / 180;
        // Las imágenes ocupan el 80 % del espacio de su posición en el anillo
        const ladoImagen = Math.min(120, 0.8 * 2 * Math.PI * anillo.radio / n);
        anillo.sombras.forEach((sombra, i) => {
            const angulo = inicio + (i * 2 * Math.PI / n) - Math.PI / 2;
            const x = centro + Math.cos(angulo) * anillo.radio;
            const y = centro + Math.sin(angulo) * anillo.radio;
            if (esCeldaImagen(sombra)) {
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
const svgCreados = new Set<string>();
for (const c of categorias) {
    const nombre = nombreBase(c.nombre) + '.svg';
    fs.writeFileSync(path.join(DESTINO_SVG, nombre), circuloASVG(c), 'utf8');
    svgCreados.add(nombre);
}
for (const f of fs.readdirSync(DESTINO_SVG).filter(f => f.toLowerCase().endsWith('.svg') && !svgCreados.has(f))) {
    fs.unlinkSync(path.join(DESTINO_SVG, f));
    console.log('Borrada imagen sin categoría:', f);
}

// ---------- 2. Categorías, Índice y Sombras ----------
const DIR_CATEGORIAS = path.join(BOVEDA, 'Categorías');
const DIR_SOMBRAS = path.join(BOVEDA, 'Sombras');
const INDICE = 'Índice';
const AVISO = '%% Nota generada por herramientas/sincronizar-circulos.ts: los cambios aquí se pierden al sincronizar. %%';
const enlace = (n: string) => `[[${n}]]`;
const celda = (s: string) => s.replace(/\|/g, '\\|');
const enlaceAtanor = (texto: string, parametro: string, valor: string) =>
    `[${texto}](${URL_ATANOR}?${parametro}=${encodeURIComponent(valor).replace(/\(/g, '%28').replace(/\)/g, '%29')})`;

// Si la sombra visible es «símbolo + nombre» (🐉 Dragón), en las notas basta el símbolo
function soloSimbolo(visible: string, nota?: string): string {
    const v = visible.trim(), nombre = nota ? nota.replace(/ \(constelación\)$/, '') : '';
    return nombre && v.endsWith(' ' + nombre) ? v.slice(0, -nombre.length).trim() : v;
}
// Símbolo y significado de una sombra; las imágenes se muestran como imagen en la nota
// y su significado, si lo tienen, va en item.significado
function partesDeSombra(sombra: string, item: Item | null | undefined, enTabla: boolean) {
    if (esCeldaImagen(sombra)) {
        return { simbolo: enTabla && sombra.startsWith('data:image') ? `![\\|48](${sombra})` : '🖼️', significado: item?.significado ?? '' };
    }
    const partes = sombra.split(':');
    return { simbolo: soloSimbolo(partes[0], item?.nota), significado: partes.length > 1 ? partes.slice(1).join(':').trim() : '' };
}

interface Aparicion { categoria: string; posicion: number; total: number; orientacion: string; simbolo: string; significado: string }
const apariciones = new Map<string, Aparicion[]>();
for (const cat of categorias) {
    const anillo = cat.anillos[0];
    (anillo.items ?? []).forEach((item, i) => {
        if (!item) return;
        if (!apariciones.has(item.nota)) apariciones.set(item.nota, []);
        apariciones.get(item.nota)!.push({
            categoria: cat.nombre, posicion: i + 1, total: anillo.sombras.length, orientacion: item.orientacion,
            ...partesDeSombra(anillo.sombras[i], item, false)
        });
    });
}

fs.mkdirSync(DIR_CATEGORIAS, { recursive: true });
const notasCategorias = new Set<string>();
for (const cat of categorias) {
    const anillo = cat.anillos[0];
    const n = anillo.sombras.length;
    const filas = anillo.sombras.map((sombra, i) => {
        const item = anillo.items?.[i] ?? null;
        const { simbolo, significado } = partesDeSombra(sombra, item, true);
        return `| ${i + 1} | ${esCeldaImagen(sombra) ? simbolo : celda(simbolo)} | ${item ? enlace(item.nota) : '?'} | ${item ? item.orientacion : ''} | ${celda(significado)} |`;
    });
    fs.writeFileSync(path.join(DIR_CATEGORIAS, cat.nombre + '.md'), [
        '---', 'tags: [categoría]', `sombras: ${n}`, '---', AVISO, `# ${cat.nombre}`, '',
        `Categoría de la **${nombreTabla(n)}**, la tabla de ${n} sombras (${enlace(INDICE)}).` + (cat.fuente ? ` Fuente: ${cat.fuente}.` : ''), '',
        enlaceAtanor('🌀 Abrir en Atanor para girarlo', 'circulo', cat.nombre), '',
        `![[${nombreBase(cat.nombre)}.svg|${n > 30 ? 720 : 360}]]`, '',
        '## Sombras', 'En el orden del círculo: la primera y las demás en sentido horario.', '',
        '| # | Símbolo | Sombra | Orientación | Significado |', '|---|---|---|---|---|', ...filas, ''
    ].join('\n'), 'utf8');
    notasCategorias.add(cat.nombre + '.md');
}
for (const f of fs.readdirSync(DIR_CATEGORIAS).filter(f => f.endsWith('.md') && !notasCategorias.has(f))) {
    fs.unlinkSync(path.join(DIR_CATEGORIAS, f));
    console.log('Borrada nota de categoría sin círculo:', f);
}

// Índice: categorías agrupadas por tabla (número de sombras), como el Módulo de Tablas de Atanor
const tamanos = [...new Set(categorias.map(c => c.anillos[0].sombras.length))];
fs.writeFileSync(path.join(BOVEDA, INDICE + '.md'), [
    '---', 'tags: [índice]', '---', AVISO, `# ${INDICE}`, '',
    'Todas las categorías, agrupadas por tabla (número de sombras) como en el Módulo de Tablas de Atanor.', '',
    ...tamanos.flatMap(t => [`## ${nombreTabla(t)} · ${t} sombras`, ...categorias.filter(c => c.anillos[0].sombras.length === t).map(c => `- ${enlace(c.nombre)}`), '']),
    ...(alineaciones.length ? ['## Ideas', 'Imágenes formadas por alineación astral.', '', ...alineaciones.map(a => `- ${enlace(a.idea)}`), ''] : [])
].join('\n'), 'utf8');

// Sombras/: solo la parte automática (la descripción es del usuario)
fs.mkdirSync(DIR_SOMBRAS, { recursive: true });
const AUTO = /%% auto-inicio[^%]*%%[\s\S]*?%% auto-fin %%/;
for (const [nota, datos] of apariciones) {
    const archivo = path.join(DIR_SOMBRAS, nota + '.md');
    const auto = [
        '%% auto-inicio: lo de abajo lo genera sincronizar-circulos.ts %%',
        '## En el Método Ícaro',
        ...datos.map(d => `- Posición ${d.posicion} de ${d.total} en ${enlace(d.categoria)} · ${d.simbolo} · hacia el ${d.orientacion.toLowerCase()}` + (d.significado ? ` · ${d.significado}` : '')),
        '%% auto-fin %%'
    ].join('\n');
    let texto = fs.existsSync(archivo) ? fs.readFileSync(archivo, 'utf8')
        : `---\ntags: [sombra]\n---\n# ${nota}\n\nDescripción pendiente.\n\n%% auto-inicio %%\n%% auto-fin %%\n`;
    texto = AUTO.test(texto) ? texto.replace(AUTO, () => auto) : texto.trimEnd() + '\n\n' + auto + '\n';
    fs.writeFileSync(archivo, texto, 'utf8');
}

// ---------- 3. Ideas ----------
const DIR_IDEAS = path.join(BOVEDA, 'Ideas');
const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
const rumbo = (g: number) => RUMBOS[Math.round((((g % 360) + 360) % 360) / 45) % 8];
const enlaceSombra = (s: string) => apariciones.has(s) ? enlace(s) : s;
const cita = (texto: string) => texto.split('\n').map(l => '> ' + l).join('\n');
fs.mkdirSync(DIR_IDEAS, { recursive: true });
const notasIdeas = new Set<string>();
for (const al of alineaciones) {
    const filas = al.circulos.map(c => {
        const n = porNombre.get(c.categoria)!.anillos[0].sombras.length;
        return `| ${nombreTabla(n)} | ${enlace(c.categoria)} | ${c.sombra ? enlaceSombra(c.sombra) : '—'} | ${celda((c.tomado ?? []).join('; '))} |`;
    });
    const reflexiones = (al.reflexiones ?? []).flatMap(r => [
        `### Hacia el ${rumbo(r.grados)} (${r.grados}°)`,
        ...r.sombras.map(s => `- ${enlace(s.categoria)} · ${enlaceSombra(s.sombra)}`), '',
        r.sintesis ? cita(r.sintesis) : '_Síntesis pendiente._', ''
    ]);
    const archivo = nombreBase(al.idea) + '.md';
    fs.writeFileSync(path.join(DIR_IDEAS, archivo), [
        '---', 'tags: [idea]', '---', AVISO, `# ${al.idea}`, '',
        `Imagen formada por alineación astral (${enlace(INDICE)}): una sombra de cada círculo, alineadas hacia el **${rumbo(al.eje)}**.`, '',
        enlaceAtanor('☉ Abrir en Atanor para girarla', 'idea', al.idea), '',
        '## Sombras alineadas', '| Tabla | Categoría | Sombra | Lo tomado |', '|---|---|---|---|', ...filas, '',
        '## Imagen', al.imagen ? cita(al.imagen) : '_Imagen pendiente._', '',
        ...(reflexiones.length ? ['## Reflexión astral', ...reflexiones] : [])
    ].join('\n'), 'utf8');
    notasIdeas.add(archivo);
}
for (const f of fs.readdirSync(DIR_IDEAS).filter(f => f.endsWith('.md') && !notasIdeas.has(f))) {
    fs.unlinkSync(path.join(DIR_IDEAS, f));
    console.log('Borrada nota de idea sin alineación:', f);
}
console.log(`Obsidian: ${categorias.length} categorías, ${apariciones.size} sombras, ${notasIdeas.size} ideas y ${svgCreados.size} imágenes`);
