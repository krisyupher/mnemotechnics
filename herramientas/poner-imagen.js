// Pone una imagen en una posición de una categoría de imágenes.
// Ejemplo:  node herramientas/poner-imagen.js "Caballeros del Zodiaco" "Dragón" ruta/dragon.jpg
//           node herramientas/poner-imagen.js "Caballeros del Zodiaco" "Shiryu" ruta/dragon.jpg
// - La categoría es un .json de Gran Atanor/Círculos/.
// - La posición se busca por el nombre de una sombra (su nota en Obsidian) en esa categoría o en
//   cualquier otra del mismo tamaño: «Shiryu» (Caballeros del Zodiaco) o «Dragón» (Octacontaóctada).
// - La imagen (JPEG o PNG, ya recortada a unos 160 px) se guarda como data URI y reemplaza el texto
//   de esa sombra; lo que había después de ":" (su significado) pasa a item.significado.
// Después ejecuta sincronizar-circulos.js.
const fs = require('fs');
const path = require('path');

const [categoria, nota, rutaImagen] = process.argv.slice(2);
if (!categoria || !nota || !rutaImagen) {
    console.error('Uso: node herramientas/poner-imagen.js "<categoría>" "<sombra>" <imagen>');
    process.exit(1);
}
const CARPETA = path.join(__dirname, '..', 'Gran Atanor', 'Círculos');
const leer = f => JSON.parse(fs.readFileSync(path.join(CARPETA, f), 'utf8'));
const archivos = fs.readdirSync(CARPETA).filter(f => f.endsWith('.json'));

const archivo = archivos.find(f => leer(f).circulos[0].nombre === categoria);
if (!archivo) { console.error(`No existe la categoría «${categoria}»`); process.exit(1); }
const doc = leer(archivo);
const destino = doc.circulos[0].anillos[0];
const n = destino.sombras.length;

let posicion = -1;
for (const f of archivos) {
    const anillo = leer(f).circulos[0].anillos[0];
    if (anillo.sombras.length !== n || !anillo.items) continue;
    posicion = anillo.items.findIndex(it => it && it.nota === nota);
    if (posicion >= 0) break;
}
if (posicion < 0) { console.error(`No encontré «${nota}» en ninguna categoría de ${n} sombras`); process.exit(1); }

const anterior = destino.sombras[posicion];
const item = destino.items && destino.items[posicion];
if (item && typeof anterior === 'string' && !anterior.startsWith('data:') && anterior.includes(':')) {
    item.significado = anterior.split(':').slice(1).join(':').trim();
}
const tipo = /\.png$/i.test(rutaImagen) ? 'png' : 'jpeg';
destino.sombras[posicion] = `data:image/${tipo};base64,` + fs.readFileSync(rutaImagen).toString('base64');
fs.writeFileSync(path.join(CARPETA, archivo), JSON.stringify(doc, null, 2) + '\n', 'utf8');
console.log(`«${nota}» → posición ${posicion + 1} de «${categoria}»`);
