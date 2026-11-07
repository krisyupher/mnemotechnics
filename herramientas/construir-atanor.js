// Construye Gran Atanor/Atanor.html a partir de sus fuentes en Gran Atanor/src/:
//   atanor.html        plantilla: marcado y JavaScript, con los huecos /*@css*/ y /*@datos*/
//   atanor.css         estilos, en el lugar de /*@css*/
//   datos-circulos.js  los círculos (CIRCULOS_LIBRO), en el lugar de /*@datos*/
// Atanor.html es generado: no editarlo a mano, se sobrescribe al construir.
// Uso (desde la carpeta MetodoIcaro):  node herramientas/construir-atanor.js
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'Gran Atanor', 'src');
const SALIDA = path.join(__dirname, '..', 'Gran Atanor', 'Atanor.html');

function construirAtanor() {
    const leer = f => fs.readFileSync(path.join(SRC, f), 'utf8');
    const html = leer('atanor.html')
        .replace('/*@css*/', () => leer('atanor.css'))
        .replace('/*@datos*/', () => leer('datos-circulos.js').replace(/\n$/, ''))
        .replace(/\r?\n/g, '\r\n');
    fs.writeFileSync(SALIDA, html, 'utf8');
    return html;
}

module.exports = { construirAtanor };

if (require.main === module) {
    construirAtanor();
    console.log('Atanor.html construido desde Gran Atanor/src/');
}
