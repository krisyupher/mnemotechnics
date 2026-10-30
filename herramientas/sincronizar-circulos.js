// Sincroniza los círculos del libro a partir de su fuente: un archivo .json por círculo en
//   Gran Atanor/Círculos del Libro/
// 1. Copia todos los círculos dentro de Atanor.html (entre /*INICIO-CIRCULOS-LIBRO*/ y /*FIN-CIRCULOS-LIBRO*/),
//    para que el selector «Círculos del Libro» funcione sin servidor en cualquier navegador.
// 2. Crea junto a cada .json una copia .html de Atanor que se abre con ese círculo ya centrado.
// 3. Genera una imagen SVG de cada círculo en la bóveda de Obsidian (MetodoIcaro/Círculos/).
// Uso (desde la carpeta MetodoIcaro):  node herramientas/sincronizar-circulos.js
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const CARPETA = path.join(RAIZ, 'Gran Atanor', 'Círculos del Libro');
const ATANOR = path.join(RAIZ, 'Gran Atanor', 'Atanor.html');
const DESTINO_SVG = path.join(RAIZ, 'MetodoIcaro', 'Círculos');

function nombreBase(circulo) {
    return circulo.nombre.replace('Pág.', 'Pág').replace(/\s*·\s*/g, ' - ').replace(/[\\/:*?"<>|]/g, '');
}

// ---------- Leer la carpeta (ordenada por número de página) ----------
const archivos = fs.readdirSync(CARPETA).filter(f => f.toLowerCase().endsWith('.json'))
    .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
const circulos = [];
archivos.forEach(f => {
    const doc = JSON.parse(fs.readFileSync(path.join(CARPETA, f), 'utf8'));
    if (doc.formato !== 'atanor-circulos' || !Array.isArray(doc.circulos)) {
        throw new Error(`${f} no tiene el formato "atanor-circulos"`);
    }
    circulos.push(...doc.circulos);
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
circulos.forEach(circulo => {
    const estado = { circulos: [], formas: [], trazos: [], dibujosLibres: [], plantillas: [circulo], encuadrar: true };
    const b64 = Buffer.from(JSON.stringify(estado), 'utf8').toString('base64');
    const copia = html
        .replace(/(<script id="state-data" type="application\/json">)[\s\S]*?(<\/script>)/, (_, ini, fin) => ini + b64 + fin)
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escaparHTML(circulo.nombre)} - Atanor</title>`);
    const archivo = path.join(CARPETA, nombreBase(circulo) + '.html');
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
circulos.forEach(circulo => {
    const archivo = path.join(DESTINO_SVG, nombreBase(circulo) + '.svg');
    fs.writeFileSync(archivo, circuloASVG(circulo), 'utf8');
    console.log('SVG:', path.relative(RAIZ, archivo));
});
