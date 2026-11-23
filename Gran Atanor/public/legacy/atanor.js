// ==========================================
// DRAG DE VENTANAS FLOTANTES
// ==========================================
function hacerArrastrable(panelId, headerId) {
    let panel = document.getElementById(panelId);
    let header = document.getElementById(headerId);
    let dragging = false; let offsetX = 0, offsetY = 0;

    header.addEventListener('mousedown', e => {
        dragging = true;
        let rect = panel.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;
    });
    window.addEventListener('mousemove', e => {
        if(dragging) {
            panel.style.left = (e.clientX - offsetX) + 'px';
            panel.style.top = (e.clientY - offsetY) + 'px';
            panel.style.right = 'auto'; 
        }
    });
    window.addEventListener('mouseup', () => dragging = false);
}

hacerArrastrable('panel-dibujo', 'panel-dibujo-header');
hacerArrastrable('ventana-visor', 'ventana-visor-header');
hacerArrastrable('ventana-alineacion', 'ventana-alineacion-header');

// ==========================================
// 1. MÓDULO DE BASE DE DATOS (LOCALSTORAGE)
// ==========================================
let db = {};
let dbTamanoActual = null;

// ==========================================
// ALMACENAMIENTO DE IMÁGENES PESADAS (INDEXEDDB)
// ==========================================
let idb = null;
const requestIDB = indexedDB.open("AtanorImagenesDB", 1);

requestIDB.onupgradeneeded = function(e) {
    let dbInstance = e.target.result;
    if (!dbInstance.objectStoreNames.contains("imagenes")) {
        dbInstance.createObjectStore("imagenes");
    }
};

requestIDB.onsuccess = function(e) {
    idb = e.target.result;
    if (typeof renderizarTablaDB === 'function') renderizarTablaDB();
};

function guardarImagenIDB(key, blob) {
    return new Promise((resolve, reject) => {
        if (!idb) return reject("IndexedDB no lista");
        let tx = idb.transaction("imagenes", "readwrite");
        let store = tx.objectStore("imagenes");
        store.put(blob, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

function obtenerImagenIDB(key) {
    return new Promise((resolve) => {
        if (!idb) return resolve(null);
        let tx = idb.transaction("imagenes", "readonly");
        let store = tx.objectStore("imagenes");
        let req = store.get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
    });
}

function inicializarDB() {
    let stored = localStorage.getItem('atanor_db');
    if(stored) {
        try {
            db = JSON.parse(stored);
        } catch(e) { console.error("Error leyendo DB global", e); }
    } else {
        db = { 
            3: [{ nombre: "Aparato Psíquico", sombras: ["Ello", "Superyó", "Yo"] }],
            8: [{ nombre: "Eones", sombras: ["Profundidad", "Silencio", "Inteligencia", "Verdad", "Palabra", "Vida", "Hombre", "Iglesia"] }] 
        };
        guardarDB();
    }
    actualizarSelectoresTamano();
}

function guardarDB() {
    localStorage.setItem('atanor_db', JSON.stringify(db));
    actualizarSelectoresTamano();
}

function obtenerTamanosDisponibles() {
    return Object.keys(db).map(Number).sort((a,b) => a - b);
}


function actualizarSelectoresTamano() {
    let tamanos = obtenerTamanosDisponibles();
    let optionsHTML = tamanos.map(s => `<option value="${s}">${Nucleo.etiquetaTabla(s)}</option>`).join('');
    
    let selCrear = document.getElementById('sel-tamano-crear');
    if(selCrear) {
        let valPrevio = selCrear.value;
        selCrear.innerHTML = optionsHTML;
        if(tamanos.includes(Number(valPrevio))) selCrear.value = valPrevio;
    }
}

function abrirModalDB() {
    document.getElementById('modal-db').style.display = 'flex';
    let tamanos = obtenerTamanosDisponibles();
    if(tamanos.length > 0 && !db[dbTamanoActual]) dbTamanoActual = tamanos[0];
    renderizarPestañasDB(); 
    renderizarTablaDB();
}

function cerrarModalDB() {
    document.getElementById('modal-db').style.display = 'none';
    if(seleccion.tipo === 'circulo') actualizarPanelPropiedades();
    dibujar(); 
}

function renderizarPestañasDB() {
    let tamanos = obtenerTamanosDisponibles();
    document.getElementById('db-tabs').innerHTML = tamanos.map(s => 
        `<div class="tab ${s === dbTamanoActual ? 'active' : ''}" onclick="cambiarPestanaDB(${s})">${Nucleo.etiquetaTabla(s)}</div>`
    ).join('');
}

function cambiarPestanaDB(s) {
    dbTamanoActual = s;
    renderizarPestañasDB(); 
    renderizarTablaDB();
}

function crearNuevaTablaDB() {
    let nuevoTamano = parseInt(document.getElementById('db-nuevo-tamano').value);
    if(nuevoTamano > 0 && !db[nuevoTamano]) {
        db[nuevoTamano] = [];
        dbTamanoActual = nuevoTamano;
        guardarDB();
        renderizarPestañasDB();
        renderizarTablaDB();
        document.getElementById('db-nuevo-tamano').value = '';
    }
}

function renderizarTablaDB() {
    if(!dbTamanoActual || !db[dbTamanoActual]) return;
    let tablaData = db[dbTamanoActual];
    
    let html = `<table><thead><tr>
                <th style="width:50px;">Orden</th>
                <th>Nombre Categoría</th>
                ${Array.from({length: dbTamanoActual}, (_, i) => `<th>Elemento ${i+1}</th>`).join('')}
                <th>Acción</th></tr></thead><tbody>`;

    tablaData.forEach((fila, fIdx) => {
        let esImagen = fila.tipo === 'imagenes';
        html += `<tr>
            <td class="controles-orden">
                <button class="btn-small" onclick="moverFilaDB(${fIdx}, -1)">▲</button>
                <button class="btn-small" onclick="moverFilaDB(${fIdx}, 1)">▼</button>
            </td>
            <td>
                <input type="text" value="${fila.nombre}" onchange="actualizarDB(${fIdx}, -1, this.value)">
                <div style="font-size:0.7em; color:#888;">${esImagen ? '(Modo Imagen)' : '(Modo Texto)'}</div>
            </td>
            ${Array.from({length: dbTamanoActual}, (_, sIdx) => {
                if (esImagen) {
                    let previewHtml = '';
                    let v = fila.sombras[sIdx];
                    if (v) {
                        if (v.startsWith('data:image')) {
                            previewHtml = `<img src="${v}" style="max-height:30px; display:block; margin:auto; margin-bottom:5px; border-radius:3px;">`;
                        } else if (v.startsWith('idb://')) {
                            let key = v.replace('idb://', '');
                            let imgId = 'preview_' + key + '_' + fIdx + '_' + sIdx;
                            previewHtml = `<img id="${imgId}" style="max-height:30px; display:block; margin:auto; margin-bottom:5px; border-radius:3px;">`;
                            obtenerImagenIDB(key).then(blob => {
                                let imgEl = document.getElementById(imgId);
                                if(imgEl && blob) imgEl.src = URL.createObjectURL(blob);
                            });
                        } else {
                            // Celda de texto dentro de una categoría de imágenes (p. ej. un nombre a la espera de su imagen)
                            previewHtml = `<input type="text" value="${v}" style="font-size:0.75em; margin-bottom:4px;" onchange="actualizarDB(${fIdx}, ${sIdx}, this.value)">`;
                        }
                    }
                    return `<td style="min-width:110px; text-align:center; background:#111;">
                                ${previewHtml}
                                <input type="file" accept="image/*" style="width:90%; font-size:0.7em; padding:2px; background:#333; color:#aaa; border:none;" onchange="procesarArchivoImagen(this, ${fIdx}, ${sIdx})">
                            </td>`;
                } else {
                    return `<td><input type="text" value="${fila.sombras[sIdx] || ''}" onchange="actualizarDB(${fIdx}, ${sIdx}, this.value)"></td>`;
                }
            }).join('')}
            <td style="text-align:center;"><button class="btn-small" style="background:#822;" onclick="borrarFilaDB(${fIdx})">X</button></td></tr>`;
    });

    html += `</tbody></table>
        <div style="display:flex; gap:10px;">
            <button onclick="nuevaFilaDB()" style="width: auto;">+ Categoría de Texto</button>
            <button onclick="nuevaFilaImagenesDB()" style="width: auto; background:#3a4a5a; border-color:#5a6a7a;">+ Categoría de Imágenes Locales</button>
        </div>`;

    document.getElementById('db-content').innerHTML = html;
}

function actualizarDB(filaIdx, sombraIdx, valor) {
    if(sombraIdx === -1) db[dbTamanoActual][filaIdx].nombre = valor;
    else db[dbTamanoActual][filaIdx].sombras[sombraIdx] = valor;
    guardarDB();
}

function nuevaFilaDB() {
    db[dbTamanoActual].push({ nombre: "Nueva Categoría", sombras: Array(dbTamanoActual).fill("?") });
    guardarDB();
    renderizarTablaDB();
}

function nuevaFilaImagenesDB() {
    db[dbTamanoActual].push({ nombre: "Nuevas Imágenes", tipo: "imagenes", sombras: Array(dbTamanoActual).fill("") });
    guardarDB();
    renderizarTablaDB();
}

async function procesarArchivoImagen(input, fIdx, sIdx) {
    if(input.files && input.files[0]) {
        let file = input.files[0];
        let imgKey = `img_${dbTamanoActual}_${fIdx}_${sIdx}_${Date.now()}`;
        
        try {
            await guardarImagenIDB(imgKey, file);
            db[dbTamanoActual][fIdx].sombras[sIdx] = `idb://${imgKey}`;
            guardarDB();
            renderizarTablaDB();
            dibujar();
        } catch(e) {
            console.error("Error guardando imagen en IndexedDB:", e);
            alert("No se pudo guardar la imagen en el almacenamiento local.");
        }
    }
}

function borrarFilaDB(idx) {
    db[dbTamanoActual].splice(idx, 1);
    guardarDB();
    renderizarTablaDB();
}

function moverFilaDB(idx, direccion) {
    let tabla = db[dbTamanoActual];
    let nuevoIdx = idx + direccion;
    if(nuevoIdx >= 0 && nuevoIdx < tabla.length) {
        let temp = tabla[idx];
        tabla[idx] = tabla[nuevoIdx];
        tabla[nuevoIdx] = temp;
        guardarDB();
        renderizarTablaDB();
    }
}

// ==========================================
// 1.5. MOTOR DE AUDIO Y FRECUENCIAS 
// ==========================================
let audioCtx = null;

function inicializarAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
}

const frecuenciasCromaticas12 = [261.63, 277.18, 293.66, 311.13, 329.63, 349.23, 369.99, 392.00, 415.30, 440.00, 466.16, 493.88];
const frecuenciasDoMayor28 = [
    65.41, 73.42, 82.41, 87.31, 98.00, 110.00, 123.47, 
    130.81, 146.83, 164.81, 174.61, 196.00, 220.00, 246.94,
    261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88,
    523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77 
];

function reproducirNotaGenerica(freq, anilloIndex) {
    let now = audioCtx.currentTime;
    let osc = audioCtx.createOscillator();
    let gainNode = audioCtx.createGain();
    let filter = audioCtx.createBiquadFilter();

    osc.frequency.setValueAtTime(freq, now);

    if (anilloIndex === 0) {
        osc.type = 'sine';
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(0.5, now + 0.04);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
        osc.start(now); osc.stop(now + 1.5);
    } 
    else if (anilloIndex === 1) {
        osc.type = 'sawtooth';
        filter.type = 'lowpass'; filter.frequency.setValueAtTime(freq * 3, now);
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(0.3, now + 0.15);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
        osc.connect(filter); filter.connect(gainNode); gainNode.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 1.8); return;
    } 
    else if (anilloIndex === 2) {
        osc.type = 'triangle';
        let vibrato = audioCtx.createOscillator(); let vibratoGain = audioCtx.createGain();
        vibrato.frequency.setValueAtTime(5, now); vibratoGain.gain.setValueAtTime(freq * 0.015, now);
        vibrato.connect(osc.frequency); vibrato.start(now); vibrato.stop(now + 1.5);

        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(0.4, now + 0.2);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
        osc.start(now); osc.stop(now + 1.5);
    } 
    else {
        osc.type = 'square';
        filter.type = 'lowpass'; filter.frequency.setValueAtTime(freq * 4, now);
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(0.25, now + 0.05);
        gainNode.gain.setValueAtTime(0.25, now + 1.0);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
        osc.connect(filter); filter.connect(gainNode); gainNode.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 1.4); return;
    }
    osc.connect(gainNode); gainNode.connect(audioCtx.destination); osc.start(now);
}

function reproducirNotaCirculo12(indiceElemento, anilloIndex) {
    inicializarAudio(); if (indiceElemento < 0 || indiceElemento >= frecuenciasCromaticas12.length) return;
    reproducirNotaGenerica(frecuenciasCromaticas12[indiceElemento], anilloIndex);
}

function reproducirNotaCirculo28(indiceElemento, anilloIndex) {
    inicializarAudio(); if (indiceElemento < 0 || indiceElemento >= frecuenciasDoMayor28.length) return;
    reproducirNotaGenerica(frecuenciasDoMayor28[indiceElemento], anilloIndex);
}

// ==========================================
// 2. ESTADO GLOBAL DE LIENZO Y MOTOR
// ==========================================
let circulos = [];
let trazos = [];
let formas = [];
let dibujosLibres = []; 

let cam = { x: 0, y: 0, zoom: 1 };
let seleccion = { tipo: null, obj: null };

// Variables de interacción
let modoTrazo = false; let trazoInicio = null; 
let modoHerramienta = 'cursor'; 
let dibujoLibreActual = null;

let arrastrandoCamara = false;
let moviendoObjeto = null; 
let girandoAnillo = null;  
let posRaton = { x: 0, y: 0 };
let posRatonMundo = { x: 0, y: 0 };

let canvas = document.getElementById('lienzo');
let ctx = canvas.getContext('2d');
let animaciones = []; 

function ajustarCanvas() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
    if(circulos.length===0 && cam.x===0) { cam.x = canvas.width/2; cam.y = canvas.height/2; }
}
window.addEventListener('resize', ajustarCanvas);
window.addEventListener('keydown', e => { if(e.key === 'Escape' && modoTrazo) toggleModoTrazo(); });

function setModoHerramienta(modo) {
    modoHerramienta = modo;
    document.querySelectorAll('#panel-dibujo-content button').forEach(b => b.classList.remove('btn-activo'));
    if(document.getElementById('btn-herr-' + modo)) {
        document.getElementById('btn-herr-' + modo).classList.add('btn-activo');
    }
    document.getElementById('contenedor-atanor').style.cursor = (modo === 'borrador') ? 'crosshair' : (modo !== 'cursor' && modo !== 'seleccionar' ? 'crosshair' : 'default');
    seleccionar(null, null); 
}

// ==========================================
// 3. RECUPERACIÓN DE ESTADO INICIAL
// ==========================================
// Si el Módulo de Tablas está vacío, empieza con las tablas de src/datos/estado-inicial.json.
// La dirección puede pedir un círculo o una idea: ?circulo=Tria%20Prima  ·  ?idea=Fe
function cargarEstadoInicial() {
    inicializarDB();
    let semilla = window.ESTADO_INICIAL;
    if(semilla && semilla.db && Object.keys(db).length <= 2) { db = JSON.parse(JSON.stringify(semilla.db)); guardarDB(); }
    let params = new URLSearchParams(location.search);
    let p = params.get('circulo') && CIRCULOS_LIBRO.find(x => x.nombre === params.get('circulo'));
    if(p) {
        circulos.push(plantillaACirculo(p, 0, 0));
        registrarTablasDeCirculo(p);
        encuadrarAlCargar = true;
    }
}

// Abre una idea pedida en la dirección (?idea=Fe), cuando el lienzo ya tiene tamaño
function abrirIdeaDeLaDireccion() {
    let idea = new URLSearchParams(location.search).get('idea');
    let doc = idea && ALINEACIONES.find(a => a.idea === idea);
    if(!doc) return;
    document.getElementById('ventana-alineacion').style.display = 'flex';
    abrirAlineacionDoc(JSON.parse(JSON.stringify(doc)));
}

let encuadrarAlCargar = false;

// Giro del texto de una sombra situada en "angle": radial (hacia afuera, volteado en la mitad
// izquierda para que se lea), siempre derecho, o tangente al anillo (gira con él)
function anguloTexto(c, angle) {
    if(c.textoRadial) return Math.cos(angle) < 0 ? angle + Math.PI : angle;
    return c.textoRecto ? 0 : angle + Math.PI/2;
}

// Ajusta la cámara para que todos los círculos quepan en pantalla
function encuadrarCirculos() {
    if(circulos.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    circulos.forEach(c => {
        let r = Math.max(60, ...c.anillos.map(a => a.radio)) + 60;
        minX = Math.min(minX, c.x - r); maxX = Math.max(maxX, c.x + r);
        minY = Math.min(minY, c.y - r); maxY = Math.max(maxY, c.y + r);
    });
    // El texto radial sobresale del círculo con tamaño fijo en pantalla: se reserva un margen extra
    let extra = circulos.some(c => c.textoRadial) ? 220 : 0;
    cam.zoom = Math.min((canvas.width - extra) / (maxX - minX), (canvas.height - extra) / (maxY - minY), 1.5);
    cam.x = canvas.width/2 - (minX + maxX)/2 * cam.zoom;
    cam.y = canvas.height/2 - (minY + maxY)/2 * cam.zoom;
}

// ==========================================
// 4. LÓGICA DE CREACIÓN (CÍRCULOS ATANOR)
// ==========================================
function crearCirculo() {
    let size = parseInt(document.getElementById('sel-tamano-crear').value);
    let c = {
        id: Date.now() + Math.random(),
        x: (canvas.width/2 - cam.x)/cam.zoom,
        y: (canvas.height/2 - cam.y)/cam.zoom,
        tamanoFuente: 18, proporcionFuente: 1.0, 
        estilo: 'luliano', mostrarLineasLulianas: true, colorLineasLulianas: '#666666',
        radioCentral: 60,
        anillos: []
    };
    circulos.push(c); añadirAnillo(c, size, 'db', ''); seleccionar('circulo', c);
}

function añadirAnillo(circulo, size, tipo, customStr) {
    let radioMax = 60; let cuentaMismoTamano = 0;
    circulo.anillos.forEach(a => { 
        if(a.radio > radioMax) radioMax = a.radio; 
        if(tipo === 'db' && a.tipo === 'db' && a.size === size) cuentaMismoTamano++;
    });

    let catIndex = 0;
    if(tipo === 'db' && db[size] && db[size].length > 0) catIndex = cuentaMismoTamano % db[size].length;

    circulo.anillos.push({
        id: Date.now() + Math.random(), size: size,
        radio: circulo.anillos.length === 0 ? 80 : radioMax + 20,
        rotacion: 0, tipo: tipo, categoriaIndex: catIndex,
        customArr: tipo === 'custom' ? customStr.split(',').map(s=>s.trim()) : []
    });
    actualizarPanelPropiedades();
}

// ==========================================
// CÍRCULOS EN JSON (FORMATO "atanor-circulos")
// Un archivo .json con { formato, version, circulos: [ { nombre, estilo, textoRecto, x?, y?,
// anillos: [ { radio, anguloInicial, sombras: [...] } ] } ] }.
// anguloInicial: grados en sentido horario desde el norte (arriba) donde va la primera sombra.
// Solo se dibuja el texto antes de ':'; lo demás es el significado.
// ==========================================

// CIRCULOS_LIBRO y ALINEACIONES los pone src/main.ts en window, desde Círculos/ y Alineaciones/.

function poblarSelectorLibro() {
    let sel = document.getElementById('sel-circulo-libro');
    if(!sel) return;
    // Agrupa por el campo "grupo" (Tablas, Combinados...) conservando el orden
    let grupos = [];
    CIRCULOS_LIBRO.forEach((p, i) => {
        let g = p.grupo || '';
        let actual = grupos.find(x => x.nombre === g);
        if(!actual) { actual = { nombre: g, opciones: [] }; grupos.push(actual); }
        actual.opciones.push(`<option value="${i}">${p.nombre}</option>`);
    });
    sel.innerHTML = grupos.map(g => g.nombre ? `<optgroup label="${g.nombre}">${g.opciones.join('')}</optgroup>` : g.opciones.join('')).join('');
}

function plantillaACirculo(p, x, y) {
    return {
        id: Date.now() + Math.random(), nombre: p.nombre || '',
        x: x, y: y,
        tamanoFuente: p.tamanoFuente || 18, proporcionFuente: p.proporcionFuente || 1.0,
        estilo: p.estilo || 'normal', textoRecto: !!p.textoRecto, textoRadial: !!p.textoRadial,
        mostrarLineasLulianas: p.mostrarLineasLulianas !== false, colorLineasLulianas: p.colorLineasLulianas || '#666666',
        transparenteLuliano: !!p.transparenteLuliano,
        radioCentral: p.radioCentral !== undefined ? p.radioCentral : 35,
        anillos: (p.anillos || []).map(a => ({
            id: Date.now() + Math.random(), size: a.sombras.length,
            nombre: a.nombre || (p.anillos.length === 1 ? p.nombre : undefined),
            radio: a.radio, rotacion: (a.anguloInicial || 0) * Math.PI / 180, tipo: 'custom', categoriaIndex: 0,
            customArr: [...a.sombras]
        }))
    };
}

function circuloAPlantilla(c, idx) {
    return {
        nombre: c.nombre || `Círculo ${idx + 1}`,
        estilo: c.estilo, textoRecto: !!c.textoRecto, textoRadial: !!c.textoRadial,
        x: Math.round(c.x), y: Math.round(c.y),
        tamanoFuente: c.tamanoFuente, proporcionFuente: c.proporcionFuente,
        radioCentral: c.radioCentral,
        mostrarLineasLulianas: c.mostrarLineasLulianas !== false, colorLineasLulianas: c.colorLineasLulianas,
        transparenteLuliano: !!c.transparenteLuliano,
        anillos: c.anillos.map((a, aIdx) => {
            let sombras = obtenerTextosAnillo(c, aIdx).slice(0, a.size);
            while(sombras.length < a.size) sombras.push('?');
            let grados = (a.rotacion * 180 / Math.PI) % 360;
            if(grados < 0) grados += 360;
            // Nombre de la tabla del anillo, para que al abrir el JSON vuelva al Módulo de Tablas
            let tablaDB = a.tipo === 'db' && db[a.size] ? db[a.size][a.categoriaIndex || 0] : null;
            let nombre = a.nombre || (tablaDB ? tablaDB.nombre : undefined);
            return { nombre: nombre, radio: a.radio, anguloInicial: Math.round(grados * 1e6) / 1e6, sombras: sombras };
        })
    };
}

// Agrega al Módulo de Tablas (atanor_db) cada anillo con nombre de un círculo importado,
// si en su tamaño aún no hay una tabla con ese nombre (nunca reemplaza las tuyas).
// Nombre del anillo: anillo.nombre o, si el círculo tiene un solo anillo, el nombre del círculo.
function registrarTablasDeCirculo(p) {
    let nuevas = 0;
    (p.anillos || []).forEach(a => {
        let nombre = a.nombre || (p.anillos.length === 1 ? p.nombre : '');
        if(!nombre || !Array.isArray(a.sombras) || a.sombras.length === 0) return;
        let size = a.sombras.length;
        if(!db[size]) db[size] = [];
        let existente = db[size].find(t => t.nombre === nombre);
        // Si la categoría cambió de nombre, la copia importada antes con el nombre viejo se renombra
        // (o se quita si ya hay una tabla con el nombre nuevo). Solo si su contenido es igual: las tuyas no se tocan.
        let anteriores = a.nombresAnteriores || (p.anillos.length === 1 && p.nombresAnteriores) || [];
        let copiaVieja = db[size].find(t => t !== existente && anteriores.includes(t.nombre)
            && t.sombras.every((s, i) => s === a.sombras[i] || !s || s === '?'));
        if(copiaVieja) {
            if(existente) db[size].splice(db[size].indexOf(copiaVieja), 1);
            else { copiaVieja.nombre = nombre; existente = copiaVieja; }
            nuevas++;
        }
        if(existente) {
            // En categorías de imágenes, completa solo las celdas vacías o con «?» (las tuyas no se tocan);
            // una celda con texto se cambia por la imagen que llegue para ella
            if(existente.tipo === 'imagenes') a.sombras.forEach((s, i) => {
                let actual = existente.sombras[i];
                if(typeof s !== 'string' || !s || s === '?' || s === actual) return;
                let actualEsImagen = typeof actual === 'string' && (actual.startsWith('data:image') || actual.startsWith('idb://'));
                if(!actual || actual === '?' || (!actualEsImagen && s.startsWith('data:image'))) { existente.sombras[i] = s; nuevas++; }
            });
            return;
        }
        let fila = { nombre: nombre, sombras: [...a.sombras] };
        // Si trae imágenes, entra como categoría de imágenes del módulo
        if(a.sombras.some(s => typeof s === 'string' && (s.startsWith('data:image') || s.startsWith('idb://')))) fila.tipo = 'imagenes';
        db[size].push(fila);
        nuevas++;
    });
    if(nuevas > 0) guardarDB();
    return nuevas;
}

function importarTablasLibro() {
    let nuevas = CIRCULOS_LIBRO.reduce((n, p) => n + registrarTablasDeCirculo(p), 0);
    let tamanos = obtenerTamanosDisponibles();
    if(!db[dbTamanoActual] && tamanos.length) dbTamanoActual = tamanos[0];
    renderizarPestañasDB(); renderizarTablaDB();
    alert(nuevas > 0 ? `Se agregaron o completaron ${nuevas} categorías en el módulo.` : 'Todas las categorías ya estaban en el módulo.');
}

function insertarCirculoLibro() {
    let plantilla = CIRCULOS_LIBRO[parseInt(document.getElementById('sel-circulo-libro').value)];
    if(!plantilla) return;
    registrarTablasDeCirculo(plantilla);
    let c = plantillaACirculo(plantilla, (canvas.width/2 - cam.x)/cam.zoom, (canvas.height/2 - cam.y)/cam.zoom);
    circulos.push(c); seleccionar('circulo', c);
}

function guardarCirculosJSON() {
    if(circulos.length === 0) { alert('No hay círculos en el lienzo para guardar.'); return; }
    let doc = { formato: 'atanor-circulos', version: 1, circulos: circulos.map(circuloAPlantilla) };
    let blob = new Blob([JSON.stringify(doc, null, 2)], {type: 'application/json;charset=utf-8'});
    let a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Mis Círculos ${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
}

// Un anillo de combinado no trae sombras, solo { categoria, radio, anguloInicial? }: las toma de la
// categoría ya cargada en el catálogo (window.CIRCULOS_LIBRO), igual que al insertar un combinado.
function resolverAnillosDeReferencia(p) {
    let catalogo = window.CIRCULOS_LIBRO || [];
    return { ...p, anillos: (p.anillos || []).map(a => {
        if(Array.isArray(a.sombras)) return a;
        let cat = catalogo.find(c => c.nombre === a.categoria && c.anillos && c.anillos[0] && Array.isArray(c.anillos[0].sombras));
        if(!cat) throw new Error(`no existe la categoría «${a.categoria}»`);
        return {
            nombre: a.nombre || cat.nombre, radio: a.radio,
            anguloInicial: a.anguloInicial !== undefined ? a.anguloInicial : cat.anillos[0].anguloInicial,
            sombras: [...cat.anillos[0].sombras]
        };
    }) };
}

function abrirCirculosJSON(input) {
    let archivo = input.files[0];
    if(!archivo) return;
    let lector = new FileReader();
    lector.onload = () => {
        try {
            let doc = JSON.parse(lector.result);
            let lista = Array.isArray(doc) ? doc : doc.circulos;
            if(!Array.isArray(lista) || lista.length === 0) throw new Error('El archivo no tiene una lista "circulos".');
            // El primer círculo queda en el centro de la pantalla; los demás conservan su posición
            // relativa o, si no traen x/y, se ponen en fila a la derecha.
            let cx = (canvas.width/2 - cam.x)/cam.zoom, cy = (canvas.height/2 - cam.y)/cam.zoom;
            let base = lista[0].x !== undefined ? { x: lista[0].x, y: lista[0].y } : null;
            let siguienteX = cx, nuevos = [];
            lista.forEach(p0 => {
                let p = resolverAnillosDeReferencia(p0);
                let radioMax = Math.max(60, ...(p.anillos || []).map(a => a.radio));
                let x, y;
                if(base && p.x !== undefined) { x = cx + p.x - base.x; y = cy + p.y - base.y; }
                else { x = siguienteX + (nuevos.length ? radioMax : 0); y = cy; }
                siguienteX = x + radioMax + 80;
                let c = plantillaACirculo(p, x, y);
                circulos.push(c); nuevos.push(c);
                registrarTablasDeCirculo(p);
            });
            seleccionar('circulo', nuevos[0]);
        } catch(e) {
            alert('No se pudo abrir el archivo de círculos: ' + e.message);
        }
        input.value = '';
    };
    lector.readAsText(archivo, 'utf-8');
}

function crearForma() {
    let lados = parseInt(document.getElementById('sel-geo-crear').value);
    let f = {
        id: Date.now() + Math.random(), lados: lados,
        x: (canvas.width/2 - cam.x)/cam.zoom, y: (canvas.height/2 - cam.y)/cam.zoom,
        radio: 200, rotacion: 0, grosor: 2, color: '#ffffff'
    };
    formas.push(f); seleccionar('forma', f);
}

function obtenerTextosAnillo(circulo, anilloIndex) {
    let anillo = circulo.anillos[anilloIndex];
    if(anillo.tipo === 'custom') {
        let res = [...anillo.customArr];
        while(res.length < anillo.size) res.push("?");
        return res.slice(0, anillo.size);
    } else {
        let tabla = db[anillo.size] || [];
        if(tabla.length === 0) return Array.from({length: anillo.size}, (_, i) => (i+1).toString());
        let catIndex = anillo.categoriaIndex || 0;
        if(catIndex >= tabla.length) catIndex = 0; 
        return tabla[catIndex].sombras;
    }
}

// ==========================================
// VISOR SIMBÓLICO (NUEVA LÓGICA)
// ==========================================
let ultimoEstadoVisor = "";

function actualizarVisorSimbolico() {
    let visor = document.getElementById('ventana-visor');
    if (visor.style.display === 'none') return;

    // Buscar primer círculo que tenga al menos un anillo de 28
    let targetCirculo = circulos.find(c => c.anillos.some(a => a.size === 28));
    if (!targetCirculo) {
        if (ultimoEstadoVisor !== "empty") {
            document.getElementById('ventana-visor-content').innerHTML = "<p style='color:#888; text-align:center;'>No hay ningún círculo de 28 activo en el lienzo.</p>";
            ultimoEstadoVisor = "empty";
        }
        return;
    }

    let anillos28 = targetCirculo.anillos.filter(a => a.size === 28);
    let anilloInterior = anillos28[0];
    let anilloExterior = anillos28.length > 1 ? anillos28[1] : null;

    // Calcula qué índice está alineado hacia arriba (-Math.PI/2)
    function obtenerIndiceArriba(anillo) {
        let normRot = anillo.rotacion % (2 * Math.PI);
        if (normRot > 0) normRot -= 2 * Math.PI;
        let idx = Math.round(-normRot / (2 * Math.PI / anillo.size)) % anillo.size;
        if (idx < 0) idx += anillo.size;
        return idx;
    }

    let indiceBase = obtenerIndiceArriba(anilloInterior);
    let numeroBase = indiceBase + 1; // 1-based (A=1, K=11)
    let nivel = anilloExterior ? obtenerIndiceArriba(anilloExterior) + 1 : 1;

    let totalCalculado = numeroBase + 28 * (nivel - 1);

    let nombreImgPrincipal = `${numeroBase} Nivel ${nivel}.png`;
    let arrayImgNumeros = [];

    // Lógica para imágenes de números
    if (totalCalculado < 100) {
        arrayImgNumeros.push(`${totalCalculado}.png`);
    } 
    else if (totalCalculado % 100 === 0 && totalCalculado < 1000) {
        // Ej: 100 -> 10.png, 0.png
        arrayImgNumeros.push(`${totalCalculado / 10}.png`, `0.png`);
    } 
    else if (totalCalculado % 100 === 0 && totalCalculado >= 1000) {
        // Ej: 4000 -> 40.png, 00.png
        arrayImgNumeros.push(`${Math.floor(totalCalculado / 100)}.png`, `00.png`);
    } 
    else if (totalCalculado >= 101 && totalCalculado <= 999 && Math.floor((totalCalculado % 100) / 10) === 0) {
        // Caso números con cero intermedio de 3 dígitos (Ej: 604 -> 60.png + 4.png)
        let decenas = Math.floor(totalCalculado / 10);
        let unidad = totalCalculado % 10;
        arrayImgNumeros.push(`${decenas}.png`, `${unidad}.png`);
    }
    else {
        // Ej: 564 -> 5.png, 64.png / 8864 -> 88.png, 64.png
        arrayImgNumeros.push(`${Math.floor(totalCalculado / 100)}.png`, `${totalCalculado % 100}.png`);
    }

    let estadoActualStr = `${nombreImgPrincipal}|${arrayImgNumeros.join(',')}`;
    
    // Solo actualizar DOM si hubo un cambio real
    if (ultimoEstadoVisor !== estadoActualStr) {
        ultimoEstadoVisor = estadoActualStr;
        
        let html = `
            <div style="width:100%; height:45%; display:flex; justify-content:center; align-items:center;">
                <img src="../../../Anexos/Sombras/${nombreImgPrincipal}" style="max-width:100%; max-height:100%; object-fit:contain; border-radius:5px; box-shadow:0 0 10px rgba(0,0,0,0.8);" alt="Sombra Principal">
            </div>
            
            <div style="display:flex; justify-content:center; gap:10px; width:100%; height:30%; margin-top:5px;">
                ${arrayImgNumeros.map(img => `<img src="../../../Anexos/Números/${img}" style="max-width:48%; max-height:100%; object-fit:contain; border-radius:5px;" alt="Num">`).join('')}
            </div>
            
            <div style="margin-top:auto; font-size:1.4em; color:#fff; font-weight:bold; letter-spacing:2px; text-shadow:0 0 10px #000;">
                Valor: ${totalCalculado}
            </div>`;
            
        document.getElementById('ventana-visor-content').innerHTML = html;
    }
}

// ==========================================
// 5. MOTOR DE RENDERIZADO
// ==========================================
function loop() {
    procesarAnimaciones(); dibujar(); requestAnimationFrame(loop);
}

function dibujar() {
    let isPrint = document.body.classList.contains('printing-mode');
    
    if(isPrint) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height); } 
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); }
    
    let colorLuz = isPrint ? '#000000' : '#ffffff';
    let colorSombra = isPrint ? 'rgba(0,0,0,0.4)' : 'rgba(255,255,255,0.4)';
    let colorFondoTexto = isPrint ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.7)';

    ctx.save();
    ctx.translate(cam.x, cam.y);
    ctx.scale(cam.zoom, cam.zoom);

    // 5.1 Dibujar Formas Base
    formas.forEach(f => {
        ctx.beginPath();
        for(let i=0; i<f.lados; i++) {
            let angle = f.rotacion + (i * 2 * Math.PI / f.lados) - Math.PI/2;
            let px = f.x + Math.cos(angle) * f.radio; let py = f.y + Math.sin(angle) * f.radio;
            if(i===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = (isPrint && f.color === '#ffffff') ? '#000000' : f.color;
        ctx.lineWidth = f.grosor / cam.zoom; ctx.stroke();
        ctx.fillStyle = (seleccion.obj === f) ? '#ffcc00' : colorSombra;
        ctx.beginPath(); ctx.arc(f.x, f.y, 6/cam.zoom, 0, Math.PI*2); ctx.fill();
    });

    // 5.2 Dibujar Dibujos Libres
    dibujosLibres.forEach(d => {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rotacion);
        ctx.scale(d.scale, d.scale);
        
        let color = (isPrint && d.color === '#ffffff') ? '#000000' : d.color;
        ctx.strokeStyle = color; ctx.fillStyle = color;
        ctx.lineWidth = d.grosor / cam.zoom / d.scale; 
        
        if (seleccion.obj === d) { ctx.shadowColor = '#ffcc00'; ctx.shadowBlur = 10; }

        if(d.tipo === 'lapiz') {
            ctx.beginPath();
            d.puntos.forEach((p, i) => { if(i===0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
            ctx.stroke();
        } else if(d.tipo === 'linea') {
            ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(d.x2, d.y2); ctx.stroke();
        } else if(d.tipo === 'circulo') {
            ctx.beginPath(); ctx.arc(0,0, d.radio, 0, Math.PI*2); ctx.stroke();
        } else if(d.tipo === 'texto') {
            ctx.font = `${d.tamano/cam.zoom}px var(--font-magical)`; 
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(d.texto, 0, 0);
        }
        ctx.restore();
    });

    // 5.3 Dibujar Trazos y Flechas (Red)
    trazos.forEach(t => {
        let p1 = calcularPuntoTrazo(t.inicio); let p2 = calcularPuntoTrazo(t.fin);
        if(!p1 || !p2) return;
        let strokeColor = (seleccion.obj === t) ? '#ffaa00' : ((isPrint && t.color === '#ffffff') ? '#000000' : t.color);
        ctx.strokeStyle = strokeColor; ctx.lineWidth = t.grosor / cam.zoom;
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
        let angulo = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        if(t.flechas === 'fin' || t.flechas === 'ambas') dibujarFlecha(p2.x, p2.y, angulo, strokeColor, t.grosor);
        if(t.flechas === 'ambas') dibujarFlecha(p1.x, p1.y, angulo + Math.PI, strokeColor, t.grosor);
    });

    // 5.4 Dibujar Círculos Atanor
    circulos.forEach(c => {
        ctx.fillStyle = (seleccion.obj === c) ? '#ffcc00' : colorLuz;
        ctx.beginPath(); ctx.arc(c.x, c.y, 8/cam.zoom, 0, Math.PI*2); ctx.fill();

        let prop = c.proporcionFuente !== undefined ? c.proporcionFuente : 1.0;

        c.anillos.forEach((anillo, aIdx) => {
            let radioHueco = c.radioCentral !== undefined ? c.radioCentral : (anillo.radio * 0.35);
            let radioInterior = (aIdx === 0) ? (c.estilo === 'luliano' ? radioHueco : 0) : c.anillos[aIdx-1].radio;
            let radioTexto = (c.estilo === 'luliano') ? (anillo.radio + radioInterior) / 2 : anillo.radio;

            if (c.estilo === 'luliano') {
                let anguloSegmento = (2 * Math.PI) / anillo.size;
                
                // 1. Dibujar la "Red Central" (telaraña de conexiones) en el centro vacío
                if(aIdx === 0 && c.mostrarLineasLulianas !== false) {
                    ctx.beginPath();
                    for(let i=0; i<anillo.size; i++) {
                        let angleA = anillo.rotacion + (i * 2 * Math.PI / anillo.size) - Math.PI/2;
                        let pxA = c.x + Math.cos(angleA) * radioInterior;
                        let pyA = c.y + Math.sin(angleA) * radioInterior;
                        
                        ctx.moveTo(c.x, c.y); // Línea hacia el centro absoluto
                        ctx.lineTo(pxA, pyA);
                        
                        // Líneas que conectan con los demás vértices interiores.
                        // Con más de 28 posiciones serían miles de líneas y taparían el círculo.
                        if(anillo.size <= 28) for(let j=i+1; j<anillo.size; j++) {
                            let angleB = anillo.rotacion + (j * 2 * Math.PI / anillo.size) - Math.PI/2;
                            ctx.moveTo(pxA, pyA);
                            ctx.lineTo(c.x + Math.cos(angleB)*radioInterior, c.y + Math.sin(angleB)*radioInterior);
                        }
                    }
                    ctx.strokeStyle = c.colorLineasLulianas || colorSombra;
                    ctx.lineWidth = 1 / cam.zoom;
                    ctx.stroke();
                }

                // 2. Dibujar las Celdas / Rectángulos Curvos Opacos
                for(let i=0; i<anillo.size; i++) {
                    let startAngle = anillo.rotacion + (i - 0.5) * anguloSegmento - Math.PI/2;
                    let endAngle = startAngle + anguloSegmento;
                    
                    ctx.beginPath();
                    ctx.arc(c.x, c.y, anillo.radio, startAngle, endAngle);
                    ctx.arc(c.x, c.y, radioInterior, endAngle, startAngle, true);
                    ctx.closePath();
                    
                    // Fondo opaco (o transparente si el usuario lo activa) para que las líneas no traspasen
                    if (!c.transparenteLuliano) {
                        ctx.fillStyle = isPrint ? '#ffffff' : '#0a0a0a';
                        ctx.fill();
                    }

                    // Dibujar los bordes de la celda
                    if (c.mostrarLineasLulianas !== false) {
                        ctx.strokeStyle = c.colorLineasLulianas || colorSombra;
                        ctx.lineWidth = 1.5 / cam.zoom;
                        ctx.stroke();
                    } else {
                        // Si se ocultan las líneas, al menos mantenemos el círculo exterior sutil
                        ctx.beginPath(); 
                        ctx.arc(c.x, c.y, anillo.radio, startAngle, endAngle);
                        ctx.strokeStyle = colorSombra; ctx.lineWidth = 1 / cam.zoom; ctx.stroke();
                    }
                }
            } else {
                // Modo normal / Clásico
                ctx.beginPath(); ctx.arc(c.x, c.y, anillo.radio, 0, Math.PI*2);
                ctx.strokeStyle = colorSombra; ctx.lineWidth = 1 / cam.zoom; ctx.stroke();
            }

            // 3. Procesamiento y dibujado de Textos e Imágenes
            let textos = obtenerTextosAnillo(c, aIdx);
            let tamanoReal = (c.tamanoFuente * Math.pow(prop, aIdx)) / cam.zoom;
            
            // Jerarquía infalible de fuentes: Primero la elegida por el usuario, luego los respaldos robustos
            let fuenteElegida = document.getElementById('sel-fuente-global') ? document.getElementById('sel-fuente-global').value : "'Palatino Linotype', 'Book Antiqua', Palatino";
            
            ctx.font = `bold ${tamanoReal}px ${fuenteElegida}, 'Times New Roman', 'Cambria Math', 'Ezra SIL', 'Frank Ruhl Libre', 'Segoe UI Symbol', 'DejaVu Sans', sans-serif`;
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            window.imgCache = window.imgCache || {};

            for(let i=0; i<anillo.size; i++) {
                let txtCompleto = textos[i] || "?";
                let angle = anillo.rotacion + (i * 2 * Math.PI / anillo.size) - Math.PI/2;
                let px = c.x + Math.cos(angle) * radioTexto; 
                let py = c.y + Math.sin(angle) * radioTexto;

                if(modoTrazo && trazoInicio && trazoInicio.cIdx === circulos.indexOf(c) && trazoInicio.rIdx === aIdx && trazoInicio.eIdx === i) {
                    ctx.save(); ctx.translate(px, py); ctx.fillStyle = '#ff5555'; ctx.beginPath(); ctx.arc(0,0, 15/cam.zoom, 0, Math.PI*2); ctx.fill(); ctx.restore();
                }

                let txtVisual = txtCompleto.split(':')[0].trim();
                let isLatex = txtVisual.startsWith('$$') && txtVisual.endsWith('$$');

                if (txtCompleto.startsWith('idb://') || txtCompleto.startsWith('data:image')) {
                    // 1. Lógica para Imágenes
                    let img = window.imgCache[txtCompleto];
                    if (!img) {
                        img = new Image();
                        window.imgCache[txtCompleto] = img;
                        if (txtCompleto.startsWith('idb://')) {
                            let key = txtCompleto.replace('idb://', '');
                            obtenerImagenIDB(key).then(blob => {
                                if (blob) {
                                    img.src = URL.createObjectURL(blob);
                                    img.onload = () => dibujar();
                                }
                            });
                        } else {
                            img.src = txtCompleto;
                            img.onload = () => dibujar();
                        }
                    } else if (img.complete && img.src) {
                        let imgSize = Math.min((anillo.radio - radioInterior) * 0.8, (radioTexto * 2 * Math.PI / anillo.size) * 0.8);
                        // Con texto radial las imágenes quedan derechas (no de lado)
                        ctx.save(); ctx.translate(px, py); ctx.rotate(c.textoRadial ? 0 : anguloTexto(c, angle));
                        ctx.drawImage(img, -imgSize/2, -imgSize/2, imgSize, imgSize); ctx.restore();
                    }
                } else if (isLatex) {
                    // 2. Lógica para Fórmulas Matemáticas LaTeX
                    let latexStr = txtVisual.slice(2, -2).trim();
                    let colorLatex = isPrint ? 'black' : 'white';
                    let imgKey = latexStr + "_" + colorLatex;
                    
                    window.latexCache = window.latexCache || {};
                    let img = window.latexCache[imgKey];
                    let pad = 4 / cam.zoom;
                    
                    if (!window.MathJax) {
                        if (!window.mjLoading) {
                            window.mjLoading = true;
                            let script = document.createElement('script');
                            script.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js";
                            script.onload = () => dibujar();
                            document.head.appendChild(script);
                        }
                    } else if (!img) {
                        img = new Image();
                        window.latexCache[imgKey] = img;
                        try {
                            let svgNode = MathJax.tex2svg(latexStr).querySelector('svg');
                            svgNode.style.color = colorLatex;
                            let vb = svgNode.getAttribute('viewBox').split(' ');
                            svgNode.setAttribute('width', (parseFloat(vb[2]) / 10) + 'px');
                            svgNode.setAttribute('height', (parseFloat(vb[3]) / 10) + 'px');
                            let svgStr = new XMLSerializer().serializeToString(svgNode);
                            img.onload = () => dibujar();
                            img.src = URL.createObjectURL(new Blob([svgStr], {type: 'image/svg+xml;charset=utf-8'}));
                        } catch(e) { console.error("Error renderizando LaTeX:", e); }
                    }

                    let scale = tamanoReal / 100;
                    let imgW = (img && img.complete && img.width) ? img.width * scale : tamanoReal;
                    let imgH = (img && img.complete && img.height) ? img.height * scale : tamanoReal;
                    
                    ctx.save(); ctx.translate(px, py); ctx.rotate(anguloTexto(c, angle));
                    ctx.fillStyle = colorFondoTexto;
                    ctx.fillRect(-imgW/2 - pad, -imgH/2 - pad, imgW + (pad*2), imgH + (pad*2));
                    
                    if (img && img.complete && img.src) {
                        ctx.drawImage(img, -imgW/2, -imgH/2, imgW, imgH);
                    }
                    ctx.restore();

                } else {
                    // 3. Lógica para Texto Normal (Incluyendo Estilo Luliano)
                    // Los emojis se piden en color; el '\uFE0E' final solo afecta a un \u00FAltimo s\u00EDmbolo sin selector
                    txtVisual = Nucleo.conPresentacionEmoji(txtVisual) + '\uFE0E';
                    // Luliano curva el texto sobre el anillo, salvo en orientación radial (nombres largos)
                    if(c.estilo === 'luliano' && !c.textoRadial) {
                        ctx.save();
                        let anchoTotal = ctx.measureText(txtVisual).width;
                        let spanAngulo = anchoTotal / radioTexto;
                        let charStartAngle = angle - spanAngulo/2;
                        
                        ctx.fillStyle = colorLuz;
                        // Por grafemas: un emoji y su selector de color se dibujan juntos
                        let chars = Nucleo.grafemas(txtVisual);
                        for(let j=0; j<chars.length; j++) {
                            let char = chars[j]; let cw = ctx.measureText(char).width;
                            let charAng = charStartAngle + (cw/2)/radioTexto;
                            ctx.save();
                            ctx.translate(c.x + Math.cos(charAng)*radioTexto, c.y + Math.sin(charAng)*radioTexto);
                            ctx.rotate(charAng + Math.PI/2);
                            ctx.fillText(char, 0, 0);
                            ctx.restore();
                            charStartAngle += cw/radioTexto;
                        }
                        ctx.restore();
                    } else {
                        ctx.save(); ctx.translate(px, py); ctx.rotate(anguloTexto(c, angle));
                        ctx.fillStyle = colorFondoTexto;
                        let tw = ctx.measureText(txtVisual).width; let padding = 4 / cam.zoom;
                        ctx.fillRect(-tw/2 - padding, -tamanoReal/2 - padding, tw + (padding*2), tamanoReal + (padding*2));
                        ctx.fillStyle = colorLuz; ctx.fillText(txtVisual, 0, 0); ctx.restore();
                    }
                }
            }
        });
    });

    if(modoTrazo && trazoInicio) {
        let p1 = calcularPuntoTrazo(trazoInicio); ctx.strokeStyle = "rgba(255, 50, 50, 0.9)"; ctx.lineWidth = 2 / cam.zoom;
        ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(posRatonMundo.x, posRatonMundo.y); ctx.stroke();
        ctx.setLineDash([]);
    }
    dibujarAlineacion();
    ctx.restore();

    // Actualiza en vivo la ventana flotante mágica si está abierta
    actualizarVisorSimbolico();
    actualizarPanelAlineacion();
}

function calcularPuntoTrazo(ref) {
    let c = circulos[ref.cIdx];
    if(!c) return null;
    if(ref.centro) return {x: c.x, y: c.y};
    let anillo = c.anillos[ref.rIdx];
    if(!anillo) return null;
    
    // Ajuste: Calcular el radio efectivo (centro de la celda si es luliano, o el borde exterior si es normal)
    let radioInterior = (ref.rIdx === 0) ? (c.estilo === 'luliano' ? anillo.radio * 0.35 : 0) : c.anillos[ref.rIdx-1].radio;
    let radioEfectivo = (c.estilo === 'luliano') ? (anillo.radio + radioInterior) / 2 : anillo.radio;
    
    let angle = anillo.rotacion + (ref.eIdx * 2 * Math.PI / anillo.size) - Math.PI/2;
    return { x: c.x + Math.cos(angle) * radioEfectivo, y: c.y + Math.sin(angle) * radioEfectivo };
}

function dibujarFlecha(x, y, angulo, color, grosor) {
    let size = 15 / cam.zoom; ctx.fillStyle = color;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angulo);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size, size/2); ctx.lineTo(-size, -size/2);
    ctx.closePath(); ctx.fill(); ctx.restore();
}

// ==========================================
// 6. INTERACCIÓN Y CONTROLES AMPLIADOS
// ==========================================
canvas.addEventListener('contextmenu', e => e.preventDefault());

function getWorldPos(e) {
    let rect = canvas.getBoundingClientRect();
    return { x: (e.clientX - rect.left - cam.x) / cam.zoom, y: (e.clientY - rect.top - cam.y) / cam.zoom };
}

canvas.addEventListener('mousedown', e => {
    posRatonMundo = getWorldPos(e);
    let rect = canvas.getBoundingClientRect();
    posRaton = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    let clicDerecho = e.button === 2;
    let clicIzquierdo = e.button === 0;

    if(clicDerecho) {
        let toque = detectarToque(posRatonMundo.x, posRatonMundo.y);
        if(toque && (toque.tipo === 'centro_circulo' || toque.tipo === 'centro_forma' || toque.tipo === 'simbolo')) {
            moviendoObjeto = { tipo: toque.tipo === 'centro_forma' ? 'centro_forma' : 'centro_circulo', c: toque.c, f: toque.f };
        } else {
            arrastrandoCamara = true; 
        }
        return;
    } 
    
    if(clicIzquierdo) {
        if(modoTrazo) { 
            let toque = detectarToque(posRatonMundo.x, posRatonMundo.y);
            manejarClicTrazo(toque); return; 
        }

        if(modoHerramienta === 'cursor') {
            let toque = detectarToque(posRatonMundo.x, posRatonMundo.y);
            if(toque) {
                if(toque.tipo === 'simbolo') {
                    girandoAnillo = { c: toque.c, a: toque.a, startAngleMouse: Math.atan2(posRatonMundo.y - toque.c.y, posRatonMundo.x - toque.c.x), startRotation: toque.a.rotacion };
                } 
                else if(toque.tipo === 'centro_circulo') seleccionar('circulo', toque.c);
                else if(toque.tipo === 'centro_forma') seleccionar('forma', toque.f);
                else if(toque.tipo === 'trazo') seleccionar('trazo', toque.t);
            } else { seleccionar(null, null); }
        }
        else if (modoHerramienta === 'borrador') {
            borrarEnPosicion(posRatonMundo.x, posRatonMundo.y);
            dibujar();
        }
        else if (modoHerramienta === 'seleccionar') {
            // 1. Prioridad: Seleccionar y mover dibujos libres/texto
            let dObj = detectarDibujoLibre(posRatonMundo.x, posRatonMundo.y);
            if(dObj) {
                seleccionar('dibujo_libre', dObj);
                moviendoObjeto = { tipo: 'dibujo_libre', obj: dObj };
            } else {
                // 2. Seleccionar y mover círculos completos, geometrías o trazos
                let toque = detectarToque(posRatonMundo.x, posRatonMundo.y);
                if(toque && (toque.tipo === 'centro_circulo' || toque.tipo === 'simbolo')) { 
                    seleccionar('circulo', toque.c); 
                    moviendoObjeto = { tipo: 'centro_circulo', c: toque.c }; 
                }
                else if(toque && toque.tipo === 'centro_forma') { 
                    seleccionar('forma', toque.f); 
                    moviendoObjeto = { tipo: 'centro_forma', f: toque.f }; 
                }
                else if(toque && toque.tipo === 'trazo') {
                    seleccionar('trazo', toque.t);
                }
                else {
                    seleccionar(null, null);
                }
            }
        }
        else if (modoHerramienta === 'texto') {
            let txt = prompt("Introduce el texto:");
            if(txt) {
                let baseSize = parseInt(document.getElementById('dibujo-grosor').value);
                let t = { id: Date.now(), tipo: 'texto', x: posRatonMundo.x, y: posRatonMundo.y, texto: txt, color: document.getElementById('dibujo-color').value, tamano: Math.max(12, baseSize * 5), rotacion: 0, scale: 1, grosor: baseSize };
                dibujosLibres.push(t);
                seleccionar('dibujo_libre', t);
                dibujar();
            }
        }
        else if (['lapiz', 'linea', 'circulo'].includes(modoHerramienta)) {
            dibujoLibreActual = {
                id: Date.now(), tipo: modoHerramienta,
                x: posRatonMundo.x, y: posRatonMundo.y,
                color: document.getElementById('dibujo-color').value,
                grosor: parseInt(document.getElementById('dibujo-grosor').value),
                rotacion: 0, scale: 1, puntos: [], x2: 0, y2: 0, radio: 0 
            };
            if(modoHerramienta === 'lapiz') dibujoLibreActual.puntos.push({x: 0, y: 0});
            dibujosLibres.push(dibujoLibreActual);
        }
    }
});

canvas.addEventListener('mousemove', e => {
    let prevMouse = { x: posRaton.x, y: posRaton.y };
    let rect = canvas.getBoundingClientRect();
    posRaton = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    posRatonMundo = getWorldPos(e);

    if(arrastrandoCamara) {
        cam.x += (posRaton.x - prevMouse.x); cam.y += (posRaton.y - prevMouse.y);
    } 
    else if(moviendoObjeto) {
        let dx = (posRaton.x - prevMouse.x) / cam.zoom; let dy = (posRaton.y - prevMouse.y) / cam.zoom;
        if(moviendoObjeto.tipo === 'centro_circulo') { moviendoObjeto.c.x += dx; moviendoObjeto.c.y += dy; }
        else if(moviendoObjeto.tipo === 'centro_forma') { moviendoObjeto.f.x += dx; moviendoObjeto.f.y += dy; }
        else if(moviendoObjeto.tipo === 'dibujo_libre') { moviendoObjeto.obj.x += dx; moviendoObjeto.obj.y += dy; }
    }
    else if(girandoAnillo) {
        let currentAngleMouse = Math.atan2(posRatonMundo.y - girandoAnillo.c.y, posRatonMundo.x - girandoAnillo.c.x);
        girandoAnillo.a.rotacion = girandoAnillo.startRotation + (currentAngleMouse - girandoAnillo.startAngleMouse);
    }
    else if(e.buttons === 1) { 
        if (modoHerramienta === 'borrador') {
            borrarEnPosicion(posRatonMundo.x, posRatonMundo.y);
        }
        else if(dibujoLibreActual) {
            if (dibujoLibreActual.tipo === 'lapiz') {
                dibujoLibreActual.puntos.push({ x: posRatonMundo.x - dibujoLibreActual.x, y: posRatonMundo.y - dibujoLibreActual.y });
            } else if (dibujoLibreActual.tipo === 'linea') {
                dibujoLibreActual.x2 = posRatonMundo.x - dibujoLibreActual.x;
                dibujoLibreActual.y2 = posRatonMundo.y - dibujoLibreActual.y;
            } else if (dibujoLibreActual.tipo === 'circulo') {
                dibujoLibreActual.radio = Math.hypot(posRatonMundo.x - dibujoLibreActual.x, posRatonMundo.y - dibujoLibreActual.y);
            }
        }
    }
});

window.addEventListener('mouseup', () => { arrastrandoCamara = false; moviendoObjeto = null; girandoAnillo = null; dibujoLibreActual = null; });

canvas.addEventListener('dblclick', e => {
    if(e.button !== 0 || modoHerramienta !== 'cursor') return;
    let pm = getWorldPos(e);
    let toque = detectarToque(pm.x, pm.y);
    if(toque && toque.tipo === 'simbolo') {
        let anillo = toque.a;
        let anguloBaseElemento = (toque.eIdx * 2 * Math.PI / anillo.size) - Math.PI/2;
        let obj = (-Math.PI/2) - anguloBaseElemento;
        let dist = (obj - anillo.rotacion) % (Math.PI*2);
        if(dist > Math.PI) dist -= Math.PI*2; if(dist < -Math.PI) dist += Math.PI*2;

        animaciones.push({ anillo: anillo, origen: anillo.rotacion, destino: anillo.rotacion + dist, progreso: 0 });

        let anilloIndex = toque.c.anillos.indexOf(anillo);
        if(anillo.size === 12) reproducirNotaCirculo12(toque.eIdx, anilloIndex);
        else if(anillo.size === 28) reproducirNotaCirculo28(toque.eIdx, anilloIndex);
    }
});

canvas.addEventListener('wheel', e => {
    e.preventDefault(); let oldZoom = cam.zoom;
    cam.zoom += e.deltaY * -0.001; cam.zoom = Math.max(0.1, Math.min(cam.zoom, 5));
    let scaleChange = cam.zoom - oldZoom;
    cam.x -= posRatonMundo.x * scaleChange; cam.y -= posRatonMundo.y * scaleChange;
}, {passive: false});

// ==========================================
// HIT TESTING & BORRADOR
// ==========================================
function detectarDibujoLibre(mx, my) {
    let umbral = 15 / cam.zoom;
    for(let i = dibujosLibres.length - 1; i >= 0; i--) {
        let d = dibujosLibres[i];
        let dx = mx - d.x; let dy = my - d.y;
        let localX = (dx * Math.cos(-d.rotacion) - dy * Math.sin(-d.rotacion)) / d.scale;
        let localY = (dx * Math.sin(-d.rotacion) + dy * Math.cos(-d.rotacion)) / d.scale;
        let umbralLocal = umbral / d.scale;

        if (d.tipo === 'texto') {
            if (Math.abs(localX) < (d.texto.length * d.tamano * 0.4) && Math.abs(localY) < d.tamano) return d;
        } else if (d.tipo === 'circulo') {
            if (Math.abs(Math.hypot(localX, localY) - d.radio) < umbralLocal + (d.grosor/2)) return d;
        } else if (d.tipo === 'linea') {
            if (distanciaPuntoSegmento(localX, localY, 0, 0, d.x2, d.y2) < umbralLocal + (d.grosor/2)) return d;
        } else if (d.tipo === 'lapiz') {
            for(let j=0; j<d.puntos.length; j+=2) { 
                if(Math.hypot(localX - d.puntos[j].x, localY - d.puntos[j].y) < umbralLocal + (d.grosor)) return d;
            }
        }
    }
    return null;
}

function borrarEnPosicion(mx, my) {
    // 1. Detección y borrado de dibujos libres (lápiz, líneas, figuras y texto)
    let d = detectarDibujoLibre(mx, my);
    if(d) {
        dibujosLibres.splice(dibujosLibres.indexOf(d), 1);
        if(seleccion.obj === d) seleccionar(null, null);
        return;
    }
    
    // 2. Detección y borrado de elementos interactivos (círculos, formas y trazos)
    let t = detectarToque(mx, my); 
    if(t) {
        if(t.tipo === 'centro_circulo' || t.tipo === 'simbolo') {
            let cIdx = circulos.indexOf(t.c);
            if (cIdx !== -1) {
                circulos.splice(cIdx, 1);
                // Limpieza y reindexación de trazos enlazados
                trazos = trazos.filter(tr => tr.inicio.cIdx !== cIdx && tr.fin.cIdx !== cIdx);
                trazos.forEach(tr => {
                    if(tr.inicio.cIdx > cIdx) tr.inicio.cIdx--;
                    if(tr.fin.cIdx > cIdx) tr.fin.cIdx--;
                });
            }
        }
        else if(t.tipo === 'centro_forma') {
            formas.splice(formas.indexOf(t.f), 1);
        }
        else if(t.tipo === 'trazo') {
            trazos.splice(trazos.indexOf(t.t), 1);
        }
        
        if(seleccion.obj === t.c || seleccion.obj === t.f || seleccion.obj === t.t) seleccionar(null, null);
    }
}

function detectarToque(mx, my) {
    let umbral = 15 / cam.zoom;
    
    // 1. Prioridad a los trazos (líneas delgadas) antes que las áreas de los círculos
    for(let i=0; i<trazos.length; i++) {
        let p1 = calcularPuntoTrazo(trazos[i].inicio); let p2 = calcularPuntoTrazo(trazos[i].fin);
        if(p1 && p2 && distanciaPuntoSegmento(mx, my, p1.x, p1.y, p2.x, p2.y) < umbral) return { tipo: 'trazo', t: trazos[i], idx: i };
    }

    // 2. Círculos y sus celdas/símbolos
    for(let i=circulos.length-1; i>=0; i--) {
        let c = circulos[i];
        if(Math.hypot(c.x - mx, c.y - my) < umbral) return { tipo: 'centro_circulo', c: c, cIdx: i };
        let prop = c.proporcionFuente !== undefined ? c.proporcionFuente : 1.0;
        for(let j=c.anillos.length-1; j>=0; j--) {
            let a = c.anillos[j];
            let radioHueco = c.radioCentral !== undefined ? c.radioCentral : (a.radio * 0.35);
            let radioInterior = (j === 0) ? (c.estilo === 'luliano' ? radioHueco : 0) : c.anillos[j-1].radio;
            
            if (c.estilo === 'luliano') {
                let distCenter = Math.hypot(mx - c.x, my - c.y);
                if (distCenter >= radioInterior && distCenter <= a.radio) {
                    let mouseAngle = Math.atan2(my - c.y, mx - c.x);
                    let anguloSegmento = (2 * Math.PI) / a.size;
                    for(let k=0; k<a.size; k++) {
                        let cellCenterAngle = a.rotacion + (k * anguloSegmento) - Math.PI/2;
                        let diff = mouseAngle - cellCenterAngle;
                        while (diff > Math.PI) diff -= 2 * Math.PI;
                        while (diff < -Math.PI) diff += 2 * Math.PI;
                        if (Math.abs(diff) <= anguloSegmento / 2) {
                            return { tipo: 'simbolo', c: c, a: a, cIdx: i, rIdx: j, eIdx: k };
                        }
                    }
                }
            } else {
                let radioTexto = a.radio;
                let radioLetraToque = Math.max(30 / cam.zoom, (c.tamanoFuente * Math.pow(prop, j)) / cam.zoom);
                for(let k=0; k<a.size; k++) {
                    let angle = a.rotacion + (k * 2 * Math.PI / a.size) - Math.PI/2;
                    let px = c.x + Math.cos(angle) * radioTexto; 
                    let py = c.y + Math.sin(angle) * radioTexto;
                    if(Math.hypot(px - mx, py - my) < radioLetraToque) {
                        return { tipo: 'simbolo', c: c, a: a, cIdx: i, rIdx: j, eIdx: k };
                    }
                }
            }
        }
    }

    // 3. Formas geométricas
    for(let i=formas.length-1; i>=0; i--) {
        if(Math.hypot(formas[i].x - mx, formas[i].y - my) < umbral) return { tipo: 'centro_forma', f: formas[i] };
    }
    
    return null;
}

function distanciaPuntoSegmento(px, py, x1, y1, x2, y2) {
    let l2 = (x1-x2)*(x1-x2) + (y1-y2)*(y1-y2);
    if(l2 === 0) return Math.hypot(px-x1, py-y1);
    let t = ((px-x1)*(x2-x1) + (py-y1)*(y2-y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t*(x2-x1)), py - (y1 + t*(y2-y1)));
}

function procesarAnimaciones() {
    for(let i=animaciones.length-1; i>=0; i--) {
        let anim = animaciones[i]; anim.progreso += 0.05; 
        if(anim.progreso >= 1) {
            anim.anillo.rotacion = anim.destino; animaciones.splice(i, 1);
        } else {
            let t = anim.progreso; let ease = t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
            anim.anillo.rotacion = anim.origen + (anim.destino - anim.origen) * ease;
        }
    }
}

// ==========================================
// 7. LÓGICA DE TRAZOS CONTINUOS (ENLACES)
// ==========================================
function toggleModoTrazo() {
    modoTrazo = !modoTrazo; trazoInicio = null;
    let btn = document.getElementById('btn-iniciar-trazo');
    if(modoTrazo) { btn.classList.add('btn-activo'); btn.innerText = "Detener Trazo (Esc)"; }
    else { btn.classList.remove('btn-activo'); btn.innerText = "Iniciar Trazo Continuo"; }
}

function manejarClicTrazo(toque) {
    let anclajeDinamico = document.getElementById('trazo-anclaje').value === 'dinamico';
    let ref = null;
    if(!toque) return; 
    if(anclajeDinamico && toque.tipo === 'simbolo') ref = { cIdx: toque.cIdx, rIdx: toque.rIdx, eIdx: toque.eIdx, centro: false };
    else if(!anclajeDinamico && toque.tipo === 'centro_circulo') ref = { cIdx: toque.cIdx, centro: true };
    else return; 

    if(!trazoInicio) { trazoInicio = ref; } 
    else {
        trazos.push({
            inicio: trazoInicio, fin: ref,
            grosor: parseInt(document.getElementById('trazo-grosor').value),
            flechas: document.getElementById('trazo-flecha').value, color: '#ffffff'
        });
        trazoInicio = null; 
    }
}

// ==========================================
// 8. PANEL DE PROPIEDADES DINÁMICO
// ==========================================
function seleccionar(tipo, obj) {
    seleccion.tipo = tipo; seleccion.obj = obj;
    actualizarPanelPropiedades();
}

function actualizarPanelPropiedades() {
    let panel = document.getElementById('panel-propiedades');
    if(!seleccion.tipo) { panel.style.display = 'none'; return; }
    
    panel.style.display = 'block';
    let html = '';

    if(seleccion.tipo === 'circulo') {
        let c = seleccion.obj;
        let prop = c.proporcionFuente !== undefined ? c.proporcionFuente : 1.0;

        html += `<h2>Propiedades del Círculo</h2>`;
        html += `<label>Estilo Visual</label>
                 <select onchange="seleccion.obj.estilo=this.value; dibujar()" style="margin-bottom:10px;">
                    <option value="normal" ${c.estilo!=='luliano'?'selected':''}>Clásico (Renglón invisible)</option>
                    <option value="luliano" ${c.estilo==='luliano'?'selected':''}>Luliano (Celdas Curvas)</option>
                 </select>
                 <label>Orientación del Texto</label>
                 <select onchange="seleccion.obj.textoRecto=(this.value==='recto'); seleccion.obj.textoRadial=(this.value==='radial'); dibujar()" style="margin-bottom:10px;">
                    <option value="gira" ${!c.textoRecto && !c.textoRadial ? 'selected' : ''}>Gira con el anillo</option>
                    <option value="recto" ${c.textoRecto && !c.textoRadial ? 'selected' : ''}>Siempre derecho</option>
                    <option value="radial" ${c.textoRadial ? 'selected' : ''}>Radial (hacia afuera, para nombres largos)</option>
                 </select>`;
                 
        if (c.estilo === 'luliano') {
            html += `<div style="display:flex; align-items:center; gap:10px; margin-bottom:5px;">
                        <input type="checkbox" id="prop-mostrar-lineas" ${c.mostrarLineasLulianas !== false ? 'checked' : ''} onchange="seleccion.obj.mostrarLineasLulianas=this.checked; dibujar()" style="width:auto; margin:0;">
                        <label for="prop-mostrar-lineas" style="margin:0; text-transform:none;">Mostrar red central y líneas radiales</label>
                     </div>
                     <div style="display:flex; align-items:center; gap:10px; margin-bottom:5px;">
                        <input type="checkbox" id="prop-transparente-luliano" ${c.transparenteLuliano ? 'checked' : ''} onchange="seleccion.obj.transparenteLuliano=this.checked; dibujar()" style="width:auto; margin:0;">
                        <label for="prop-transparente-luliano" style="margin:0; text-transform:none;">Fondo de celdas transparente</label>
                     </div>
                     <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                         <input type="color" value="${c.colorLineasLulianas || '#666666'}" onchange="seleccion.obj.colorLineasLulianas=this.value; dibujar()" style="width:40px; height:25px; padding:0; margin:0;">
                         <label style="margin:0; text-transform:none;">Color de las líneas</label>
                     </div>`;
            
            let radioHuecoActual = c.radioCentral !== undefined ? c.radioCentral : (c.anillos[0] ? Math.round(c.anillos[0].radio * 0.35) : 30);
            html += `<label>Radio Central (Hueco)</label>
                     <input type="number" value="${radioHuecoActual}" onchange="seleccion.obj.radioCentral=parseInt(this.value); dibujar()" style="margin-bottom:15px;">`;
        }
        
        html += `<label>Tamaño Letra Base</label><input type="number" value="${c.tamanoFuente}" onchange="seleccion.obj.tamanoFuente=parseInt(this.value); dibujar()">`;
        html += `<label>Proporción (Anillos)</label>
                 <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <input type="number" step="0.05" min="0.1" value="${prop}" onchange="seleccion.obj.proporcionFuente=parseFloat(this.value); dibujar()" style="margin:0;">
                 </div>`;
        
        html += `<h3>Añadir Anillo Concéntrico</h3>
                 <div style="display:flex; gap:5px; margin-bottom:5px;">
                    <select id="prop-sel-tamano">
                        ${obtenerTamanosDisponibles().map(s => `<option value="${s}">${Nucleo.etiquetaTabla(s)}</option>`).join('')}
                        <option value="custom">Secuencia Libre</option>
                    </select>
                    <button onclick="ejecutarAñadirAnillo()">Añadir</button>
                 </div>
                 <input type="text" id="prop-custom-text" placeholder="Ej: A, B, C, D" style="display:none; font-size:0.8em;">`;
        
        html += `<h3>Lista de Anillos</h3>`;
        c.anillos.forEach((a, i) => {
            let dropdownHtml = '';
            if(a.tipo === 'db') {
                let tabla = db[a.size] || [];
                if(tabla.length > 0) {
                    dropdownHtml = `<select style="flex-grow:1; width:10px; padding:2px; margin:0; font-size:0.8em; height:auto; background:#333;" onchange="seleccion.obj.anillos[${i}].categoriaIndex=parseInt(this.value); dibujar()">`;
                    tabla.forEach((cat, catIdx) => {
                        let selected = (a.categoriaIndex === catIdx || (a.categoriaIndex === undefined && catIdx === 0)) ? 'selected' : '';
                        dropdownHtml += `<option value="${catIdx}" ${selected}>${cat.nombre}</option>`;
                    });
                    dropdownHtml += `</select>`;
                } else { dropdownHtml = `<span style="font-size:0.7em; color:#888;">(Sin cats.)</span>`; }
            } else { dropdownHtml = `<span style="font-size:0.7em; color:#888;">(Libre)</span>`; }

            html += `<div class="fila-anillo">
                        <div style="display:flex; justify-content:space-between; width:100%; align-items:center;">
                            <b style="font-size:0.85em;">Anillo ${i} (${a.size} pos.)</b>
                            <div style="display:flex; gap: 3px;">
                                <button class="btn-small" style="background:#444;" onclick="moverAnillo(${i}, -1)">▲</button>
                                <button class="btn-small" style="background:#444;" onclick="moverAnillo(${i}, 1)">▼</button>
                                <button class="btn-small" style="background:#622; margin-left: 5px;" onclick="borrarAnillo(${i})">X</button>
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; margin-top:5px; gap:5px; width:100%;">
                            <span style="font-size:0.7em; color:#aaa;">Radio:</span>
                            <input type="number" value="${a.radio}" style="width:50px; padding:2px; height:auto; margin:0; font-size:0.8em;" onchange="seleccion.obj.anillos[${i}].radio=parseInt(this.value); dibujar()">
                            ${dropdownHtml}
                        </div>
                     </div>`;
        });
        html += `<button style="background:#822; margin-top: 15px;" onclick="eliminarObjetoActual()">Destruir Círculo Completo</button>`;

    } else if(seleccion.tipo === 'forma') {
        let f = seleccion.obj;
        html += `<h2>Propiedades Geométricas</h2>
                 <label>Lados</label><input type="number" value="${f.lados}" min="3" onchange="seleccion.obj.lados=parseInt(this.value); dibujar()">
                 <label>Radio</label><input type="number" value="${f.radio}" onchange="seleccion.obj.radio=parseInt(this.value); dibujar()">
                 <label>Rotación</label><input type="range" min="0" max="6.28" step="0.1" value="${f.rotacion}" oninput="seleccion.obj.rotacion=parseFloat(this.value); dibujar()">
                 <label>Grosor</label><input type="number" value="${f.grosor}" onchange="seleccion.obj.grosor=parseInt(this.value); dibujar()">
                 <label>Color</label><input type="color" value="${f.color}" onchange="seleccion.obj.color=this.value; dibujar()">
                 <button style="background:#822; margin-top: 15px;" onclick="eliminarObjetoActual()">Destruir Geometría</button>`;
        
    } else if(seleccion.tipo === 'trazo') {
        let t = seleccion.obj;
        html += `<h2>Propiedades del Trazo</h2>
                 <label>Grosor</label><input type="number" value="${t.grosor}" onchange="seleccion.obj.grosor=parseInt(this.value); dibujar()">
                 <label>Color</label><input type="color" value="${t.color}" onchange="seleccion.obj.color=this.value; dibujar()">
                 <label>Flechas</label>
                 <select onchange="seleccion.obj.flechas=this.value; dibujar()">
                    <option value="ninguna" ${t.flechas==='ninguna'?'selected':''}>Sin flecha</option>
                    <option value="fin" ${t.flechas==='fin'?'selected':''}>Fin</option>
                    <option value="ambas" ${t.flechas==='ambas'?'selected':''}>Ambas</option>
                 </select>
                 <button style="background:#822; margin-top: 15px;" onclick="eliminarObjetoActual()">Destruir Trazo</button>`;

    } else if(seleccion.tipo === 'dibujo_libre') {
        let d = seleccion.obj;
        html += `<h2>Edición de Elemento</h2>`;
        
        if (d.tipo === 'texto') {
            html += `<label>Texto</label><input type="text" value="${d.texto}" oninput="seleccion.obj.texto=this.value; dibujar()">`;
            html += `<label>Tamaño Letra</label><input type="number" value="${d.tamano}" oninput="seleccion.obj.tamano=parseInt(this.value); dibujar()">`;
        } else {
            html += `<label>Grosor del Trazo</label><input type="number" value="${d.grosor}" oninput="seleccion.obj.grosor=parseInt(this.value); dibujar()">`;
        }
        
        html += `<label>Color</label><input type="color" value="${d.color}" oninput="seleccion.obj.color=this.value; dibujar()">`;
        html += `<label>Escala (Multiplicador)</label><input type="number" step="0.1" value="${d.scale}" oninput="seleccion.obj.scale=parseFloat(this.value); dibujar()">`;
        html += `<label>Rotación</label><input type="range" min="0" max="6.28" step="0.1" value="${d.rotacion}" oninput="seleccion.obj.rotacion=parseFloat(this.value); dibujar()">`;
        html += `<button style="background:#2a4a2a; margin-top: 10px;" onclick="duplicarDibujo()">📑 Copiar / Duplicar</button>`;
        html += `<button style="background:#822; margin-top: 10px;" onclick="eliminarObjetoActual()">Destruir Elemento</button>`;
    }

    panel.innerHTML = html;
    let sel = document.getElementById('prop-sel-tamano');
    if(sel) sel.addEventListener('change', e => document.getElementById('prop-custom-text').style.display = e.target.value === 'custom' ? 'block' : 'none');
}

function ejecutarAñadirAnillo() {
    let c = seleccion.obj;
    let val = document.getElementById('prop-sel-tamano').value;
    if(val === 'custom') añadirAnillo(c, document.getElementById('prop-custom-text').value.split(',').length, 'custom', document.getElementById('prop-custom-text').value || "1,2,3");
    else añadirAnillo(c, parseInt(val), 'db', '');
}

function moverAnillo(idx, direccion) {
    let c = seleccion.obj; let nuevoIdx = idx + direccion;
    if (nuevoIdx < 0 || nuevoIdx >= c.anillos.length) return;
    
    let tempAnillo = c.anillos[idx]; c.anillos[idx] = c.anillos[nuevoIdx]; c.anillos[nuevoIdx] = tempAnillo;
    let tempRadio = c.anillos[idx].radio; c.anillos[idx].radio = c.anillos[nuevoIdx].radio; c.anillos[nuevoIdx].radio = tempRadio;
    
    let cIdx = circulos.indexOf(c);
    trazos.forEach(t => {
        if (t.inicio.cIdx === cIdx) { if (t.inicio.rIdx === idx) t.inicio.rIdx = nuevoIdx; else if (t.inicio.rIdx === nuevoIdx) t.inicio.rIdx = idx; }
        if (t.fin.cIdx === cIdx) { if (t.fin.rIdx === idx) t.fin.rIdx = nuevoIdx; else if (t.fin.rIdx === nuevoIdx) t.fin.rIdx = idx; }
    });
    actualizarPanelPropiedades(); dibujar();
}

function borrarAnillo(idx) {
    seleccion.obj.anillos.splice(idx, 1);
    let cIdx = circulos.indexOf(seleccion.obj);
    trazos = trazos.filter(t => !((t.inicio.cIdx===cIdx && t.inicio.rIdx===idx) || (t.fin.cIdx===cIdx && t.fin.rIdx===idx)));
    trazos.forEach(t => { if(t.inicio.cIdx===cIdx && t.inicio.rIdx > idx) t.inicio.rIdx--; if(t.fin.cIdx===cIdx && t.fin.rIdx > idx) t.fin.rIdx--; });
    actualizarPanelPropiedades();
}

function duplicarDibujo() {
    if (seleccion.tipo === 'dibujo_libre') {
        let copia = JSON.parse(JSON.stringify(seleccion.obj));
        copia.id = Date.now();
        copia.x += 50 / cam.zoom; 
        copia.y += 50 / cam.zoom;
        dibujosLibres.push(copia);
        seleccionar('dibujo_libre', copia);
        dibujar();
    }
}

function eliminarObjetoActual() {
    if(seleccion.tipo === 'circulo') {
        let idx = circulos.indexOf(seleccion.obj); circulos.splice(idx, 1);
        trazos = trazos.filter(t => t.inicio.cIdx !== idx && t.fin.cIdx !== idx);
        trazos.forEach(t => { if(t.inicio.cIdx > idx) t.inicio.cIdx--; if(t.fin.cIdx > idx) t.fin.cIdx--; });
    } else if(seleccion.tipo === 'forma') formas.splice(formas.indexOf(seleccion.obj), 1);
    else if(seleccion.tipo === 'trazo') trazos.splice(trazos.indexOf(seleccion.obj), 1);
    else if(seleccion.tipo === 'dibujo_libre') dibujosLibres.splice(dibujosLibres.indexOf(seleccion.obj), 1);
    
    seleccionar(null, null); dibujar();
}

// ==========================================
// 9. EXPORTACIÓN Y CAPTURAS
// ==========================================
function tomarCaptura(modoClaro) {
    seleccionar(null, null); 
    if(modoClaro) document.body.classList.add('printing-mode');
    dibujar(); 

    setTimeout(() => {
        html2canvas(document.getElementById('contenedor-atanor'), {
            backgroundColor: modoClaro ? "#ffffff" : null 
        }).then(canvasImg => {
            let a = document.createElement('a');
            a.download = `Atanor_${modoClaro ? 'Claro' : 'Oscuro'}_${Date.now()}.png`;
            a.href = canvasImg.toDataURL("image/png");
            a.click();
            if(modoClaro) document.body.classList.remove('printing-mode');
            dibujar(); 
        });
    }, 150);
}

// Espacio de trabajo en un archivo .json (formato "atanor-espacio"): tablas, círculos, formas, trazos y dibujos
function guardarEspacioJSON() {
    let espacio = { formato: 'atanor-espacio', version: 1, db, circulos, formas, trazos, dibujosLibres, cam };
    let a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(espacio)], {type: 'application/json;charset=utf-8'}));
    a.download = `Atanor_Espacio_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
}

// Abre un espacio .json o una «memoria» .html guardada con la versión sin servidor (su estado va
// en base64 dentro de <script id="state-data">). Las tablas se suman a las tuyas sin reemplazar ninguna.
function abrirEspacio(input) {
    let archivo = input.files[0];
    if(!archivo) return;
    let lector = new FileReader();
    lector.onload = () => {
        try {
            let texto = lector.result, json;
            if(/\.html?$/i.test(archivo.name)) {
                let m = texto.match(/<script id="state-data" type="application\/json">([\s\S]*?)<\/script>/);
                if(!m || !m[1].trim()) throw new Error('Ese .html no trae un espacio guardado.');
                json = JSON.parse(decodeURIComponent(escape(atob(m[1].trim()))));
            } else {
                json = JSON.parse(texto);
            }
            let nuevas = 0;
            Object.entries(json.db || {}).forEach(([size, tablas]) => {
                if(!db[size]) db[size] = [];
                tablas.forEach(t => { if(!db[size].some(x => x.nombre === t.nombre)) { db[size].push(t); nuevas++; } });
            });
            guardarDB(); actualizarSelectoresTamano();
            circulos = json.circulos || []; formas = json.formas || []; trazos = json.trazos || [];
            dibujosLibres = json.dibujosLibres || []; cam = json.cam || cam;
            alineacion = null; seleccionar(null, null);
            alert(`Espacio abierto. Se agregaron ${nuevas} tablas al Módulo de Tablas.`);
        } catch(e) {
            alert('No se pudo abrir el espacio: ' + e.message);
        }
        input.value = '';
    };
    lector.readAsText(archivo, 'utf-8');
}

// ==========================================
// ALINEACIÓN ASTRAL (El Método Ícaro, págs. 56–59)
// La idea va al centro, como el Sol. De cada círculo elegido se alinea una sombra en el eje.
// Al entrar en ella se toma lo que guarda: su columna, la misma posición en las demás categorías de
// su tabla. Con lo tomado se compone la imagen de la idea. Las sombras que quedan alineadas en otros
// rumbos dan la reflexión astral. Se guarda como archivo .json con formato "atanor-alineacion":
// { formato, version, idea, eje, circulos: [{ categoria, sombra, tomado }], imagen,
//   reflexiones: [{ grados, sombras: [{ categoria, sombra }], sintesis }] }
// eje y grados: rumbo en grados en sentido horario desde el norte (180 = sur).
// ==========================================
const RUMBOS = Nucleo.RUMBOS;
const COLORES_REFLEXION = ['#d05050', '#5090d0', '#50b070', '#b070d0', '#d09040', '#40b0b0'];
// { idea, eje, circulo, anillos: [{ indice, tomado: [] }], imagen, sintesis: { grados: texto }, tolerancia, abierta }
let alineacion = null;
let firmaAlineacion = '';

// La geometría y las columnas están en src/core (probadas con Vitest); aquí solo se conectan al estado.
const escAlin = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nombreRumbo = Nucleo.nombreRumbo;
const esCeldaImagen = Nucleo.esCeldaImagen;
const nombreSombra = Nucleo.nombreSombra;

function categoriasParaAlinear() {
    return CIRCULOS_LIBRO.filter(p => p.grupo !== 'Combinados' && p.anillos.length === 1);
}
function categoriaPorNombre(nombre) {
    return categoriasParaAlinear().find(p => p.nombre === nombre);
}

function cargarDesfases() {
    try { return JSON.parse(localStorage.getItem('atanor_desfases')) || {}; } catch(e) { return {}; }
}
// El desfase de columnas se deduce del Módulo de Tablas y puede corregirse a mano
// (se guarda en localStorage → atanor_desfases)
function desfaseColumnas(cat) {
    let guardados = cargarDesfases();
    if(guardados[cat.nombre] !== undefined) return { desfase: guardados[cat.nombre], seguro: true };
    return Nucleo.deducirDesfase(cat.anillos[0].sombras, db);
}
function correrColumnas(nombreCategoria) {
    let cat = categoriaPorNombre(nombreCategoria), n = cat.anillos[0].sombras.length;
    let guardados = cargarDesfases();
    guardados[nombreCategoria] = (desfaseColumnas(cat).desfase + 1) % n;
    localStorage.setItem('atanor_desfases', JSON.stringify(guardados));
    firmaAlineacion = '';
}
function contenidoDeSombra(cat, i) {
    let n = cat.anillos[0].sombras.length;
    let mismaTabla = categoriasParaAlinear().filter(p => p.anillos[0].sombras.length === n);
    return Nucleo.contenidoDeSombra(cat, i, mismaTabla, db, desfaseColumnas(cat));
}

function sombraEnEje(anillo) {
    return Nucleo.sombraEnEje(anillo, alineacion.eje);
}
function girarSombraAlEje(aIdx, k) {
    let anillo = alineacion.circulo.anillos[aIdx];
    let destino = Nucleo.rotacionParaEje(anillo.size, k, alineacion.eje);
    let dif = ((destino - anillo.rotacion) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;   // camino más corto
    animaciones.push({ anillo: anillo, origen: anillo.rotacion, destino: anillo.rotacion + dif, progreso: 0 });
}
function calcularReflexion() {
    return Nucleo.calcularReflexion(alineacion.circulo.anillos, alineacion.eje, alineacion.tolerancia);
}

// Forma en el lienzo el círculo de la idea, con un anillo por categoría (del centro hacia afuera)
// datos: { idea, eje, circulos: [{ categoria, sombra?, tomado? }], imagen?, reflexiones? }
function crearAlineacion(datos) {
    let faltan = datos.circulos.filter(d => !categoriaPorNombre(d.categoria)).map(d => d.categoria);
    if(faltan.length) alert('No existen estas categorías y se omiten: ' + faltan.join(', '));
    let elegidos = datos.circulos.filter(d => categoriaPorNombre(d.categoria));
    if(!elegidos.length) return;
    if(alineacion && circulos.includes(alineacion.circulo)) circulos.splice(circulos.indexOf(alineacion.circulo), 1);
    let cats = elegidos.map(d => categoriaPorNombre(d.categoria));
    let grande = cats.some(p => p.anillos[0].sombras.length > 30);
    let radio = 150;
    let plantilla = {
        nombre: datos.idea, estilo: 'normal', textoRecto: !grande, textoRadial: grande, tamanoFuente: grande ? 12 : 18, radioCentral: 70,
        anillos: cats.map((p, k) => {
            let n = p.anillos[0].sombras.length;
            if(k > 0) radio += n > 30 ? 160 : 90;
            if(n > 30) radio = Math.max(radio, 600);
            return { nombre: p.nombre, radio: radio, anguloInicial: p.anillos[0].anguloInicial, sombras: p.anillos[0].sombras };
        })
    };
    let c = plantillaACirculo(plantilla, (canvas.width/2 - cam.x)/cam.zoom, (canvas.height/2 - cam.y)/cam.zoom);
    circulos.push(c);
    let sintesis = {};
    (datos.reflexiones || []).forEach(r => { if(r.sintesis) sintesis[Math.round(r.grados) % 360] = r.sintesis; });
    alineacion = {
        idea: datos.idea, eje: datos.eje ?? 180, circulo: c, imagen: datos.imagen || '', sintesis: sintesis,
        tolerancia: alineacion ? alineacion.tolerancia : 1, abierta: null,
        anillos: elegidos.map(() => ({ indice: null, tomado: [] }))
    };
    // Cada sombra elegida queda en el eje
    elegidos.forEach((d, aIdx) => {
        let cat = cats[aIdx], n = cat.anillos[0].sombras.length;
        let k = d.sombra ? [...Array(n).keys()].find(i => nombreSombra(cat, i) === d.sombra) : undefined;
        if(k === undefined) return;
        c.anillos[aIdx].rotacion = Nucleo.rotacionParaEje(n, k, alineacion.eje);
        alineacion.anillos[aIdx] = { indice: k, tomado: [...(d.tomado || [])] };
    });
    encuadrarCirculos();
    renderizarConfigAlineacion();
    firmaAlineacion = '';
}

function formarCirculoAlineacion() {
    let elegidas = [...document.querySelectorAll('#alin-categorias input:checked')].map(x => x.value);
    if(!elegidas.length) { alert('Elige al menos un círculo.'); return; }
    let idea = document.getElementById('alin-idea').value.trim() || 'Idea';
    let eje = parseFloat(document.getElementById('alin-eje').value);
    // Conserva la sombra y lo tomado de los círculos que ya estaban
    let previos = alineacion ? alineacion.circulo.anillos.map((a, aIdx) => {
        let cat = categoriaPorNombre(a.nombre), en = sombraEnEje(a);
        return { categoria: a.nombre, sombra: en.alineada ? nombreSombra(cat, en.indice) : null, tomado: alineacion.anillos[aIdx].tomado };
    }) : [];
    crearAlineacion({
        idea: idea, eje: eje, imagen: alineacion ? alineacion.imagen : '',
        reflexiones: alineacion ? Object.entries(alineacion.sintesis).map(([g, s]) => ({ grados: +g, sintesis: s })) : [],
        circulos: elegidas.map(nombre => previos.find(p => p.categoria === nombre) || { categoria: nombre })
    });
}

function cambiarEjeAlineacion(valor) {
    if(!alineacion) return;
    let indices = alineacion.circulo.anillos.map(a => sombraEnEje(a));
    alineacion.eje = parseFloat(valor);
    indices.forEach((en, aIdx) => { if(en.alineada) girarSombraAlEje(aIdx, en.indice); });
}

function elegirSombraAlineacion(aIdx, valor) {
    if(valor === '') return;
    alineacion.anillos[aIdx] = { indice: parseInt(valor), tomado: [] };
    alineacion.abierta = aIdx;
    girarSombraAlEje(aIdx, parseInt(valor));
}

function alternarTomado(aIdx, texto, marcado) {
    let lista = alineacion.anillos[aIdx].tomado;
    if(marcado && !lista.includes(texto)) lista.push(texto);
    if(!marcado && lista.includes(texto)) lista.splice(lista.indexOf(texto), 1);
    firmaAlineacion = '';
}
function agregarTomadoPropio(aIdx) {
    let input = document.getElementById('alin-propio-' + aIdx);
    let texto = input.value.trim();
    if(texto) alternarTomado(aIdx, texto, true);
}

function abrirVentanaAlineacion() {
    document.getElementById('ventana-alineacion').style.display = 'flex';
    renderizarConfigAlineacion();
    firmaAlineacion = '';
}

function renderizarConfigAlineacion() {
    let porTabla = {};
    categoriasParaAlinear().forEach(p => { let n = p.anillos[0].sombras.length; (porTabla[n] = porTabla[n] || []).push(p.nombre); });
    let elegidas = alineacion ? alineacion.circulo.anillos.map(a => a.nombre) : [];
    let eje = alineacion ? alineacion.eje : 180;
    let guardadas = typeof ALINEACIONES !== 'undefined' ? ALINEACIONES : [];
    document.getElementById('alin-config').innerHTML = `
        <label>Idea (el Sol, en el centro)</label>
        <input type="text" id="alin-idea" value="${escAlin(alineacion ? alineacion.idea : '')}" placeholder="Ej: Fe" oninput="if(alineacion){ alineacion.idea = this.value; alineacion.circulo.nombre = this.value; }">
        <label>Eje de la alineación</label>
        <select id="alin-eje" onchange="cambiarEjeAlineacion(this.value)">
            ${RUMBOS.map((r, i) => `<option value="${i * 45}" ${i * 45 === eje ? 'selected' : ''}>${r}</option>`).join('')}
        </select>
        <label>Círculos (del centro hacia afuera)</label>
        <div id="alin-categorias">
            ${Object.keys(porTabla).map(Number).sort((a, b) => a - b).map(n => `<div class="alin-tabla"><span>${Nucleo.etiquetaTabla(n)}</span>
                ${porTabla[n].map(nombre => `<label class="alin-check"><input type="checkbox" value="${escAlin(nombre)}" ${elegidas.includes(nombre) ? 'checked' : ''}>${escAlin(nombre)}</label>`).join('')}
            </div>`).join('')}
        </div>
        <button onclick="formarCirculoAlineacion()" style="margin-top:8px; background:#4a3e14; border-color:#8a7a3a;">🌀 Formar círculo</button>
        <h3>Ideas guardadas</h3>
        <div style="display:flex; gap:5px;">
            <select id="alin-guardadas">${guardadas.map((a, i) => `<option value="${i}">${escAlin(a.idea)}</option>`).join('') || '<option value="">(ninguna)</option>'}</select>
            <button onclick="abrirAlineacionGuardada()" style="width:auto;">Abrir</button>
        </div>
        <button onclick="guardarAlineacionJSON()" style="background:#2a3a5a; margin-top:6px;">💾 Guardar alineación (JSON)</button>
        <button onclick="document.getElementById('input-alineacion-json').click()" style="background:#2a3a5a;">📂 Abrir alineación (JSON)</button>
        <input type="file" id="input-alineacion-json" accept=".json,application/json" style="display:none" onchange="abrirAlineacionJSON(this)">`;
}

// Se vuelve a dibujar solo cuando cambia lo que se ve (sombras en el eje, reflexión...), para no
// interrumpir lo que estás escribiendo
function actualizarPanelAlineacion() {
    let ventana = document.getElementById('ventana-alineacion');
    if(ventana.style.display !== 'flex') return;
    if(alineacion && !circulos.includes(alineacion.circulo)) { alineacion = null; renderizarConfigAlineacion(); firmaAlineacion = ''; }
    let firma = 'vacía';
    if(alineacion) {
        // Si giras un anillo a mano hasta otra sombra, lo tomado de la anterior ya no vale
        let ejes = alineacion.circulo.anillos.map((a, aIdx) => {
            let en = sombraEnEje(a), estado = alineacion.anillos[aIdx];
            if(en.alineada && estado.indice !== en.indice) { estado.indice = en.indice; estado.tomado = []; }
            return en.alineada ? en.indice : -1;
        });
        firma = JSON.stringify([ejes, calcularReflexion().map(g => [g.grados, g.puntos.map(p => p.aIdx + '.' + p.k)]),
            alineacion.tolerancia, alineacion.abierta, alineacion.anillos.map(a => a.tomado.length)]);
    }
    if(firma === firmaAlineacion) return;
    firmaAlineacion = firma;
    renderizarTrabajoAlineacion();
}

function textoSombraHTML(texto) {
    if(esCeldaImagen(texto)) return '🖼️';
    // Sin el rumbo de origen entre paréntesis, que al girar el anillo ya no es el suyo
    let partes = texto.replace(/\s*\((Norte|Sur|Este|Oeste|Noreste|Noroeste|Sureste|Suroeste)\)$/, '').split(':');
    return `<b>${escAlin(partes[0].trim())}</b>` + (partes.length > 1 ? ` <span class="alin-nota">${escAlin(partes.slice(1).join(':').trim())}</span>` : '');
}

function renderizarTrabajoAlineacion() {
    let caja = document.getElementById('alin-trabajo');
    if(!alineacion) {
        caja.innerHTML = `<p class="alin-nota" style="margin-top:12px;">Escribe la idea, marca los círculos que te parezcan útiles y pulsa «Formar círculo».</p>`;
        return;
    }
    let c = alineacion.circulo, html = `<h3>Sombras en el eje (${RUMBOS[Math.round(alineacion.eje / 45) % 8].toLowerCase()})</h3>`;
    c.anillos.forEach((a, aIdx) => {
        let cat = categoriaPorNombre(a.nombre), en = sombraEnEje(a), estado = alineacion.anillos[aIdx];
        html += `<div class="alin-anillo"><div><span class="alin-nota">${Nucleo.etiquetaTabla(a.size)} ·</span> <b>${escAlin(a.nombre)}</b></div>
            <select onchange="elegirSombraAlineacion(${aIdx}, this.value)">
                <option value="" ${en.alineada ? '' : 'selected'}>— elige una sombra —</option>
                ${a.customArr.map((s, k) => `<option value="${k}" ${en.alineada && en.indice === k ? 'selected' : ''}>${escAlin(nombreSombra(cat, k))}</option>`).join('')}
            </select>`;
        if(en.alineada) {
            let abierta = alineacion.abierta === aIdx;
            html += `<button class="btn-small" style="width:auto;" onclick="alineacion.abierta = ${abierta ? 'null' : aIdx}; firmaAlineacion='';">${abierta ? '▲ Salir de la sombra' : '🚪 Entrar en la sombra'}</button>
                ${estado.tomado.length ? `<span class="alin-nota"> ${estado.tomado.length} tomada(s)</span>` : ''}`;
            if(abierta) {
                let { filas, seguro } = contenidoDeSombra(cat, en.indice);
                let textos = filas.map(f => f.texto);
                html += `<div class="alin-columna">
                    <div class="alin-nota">Lo que guarda esta sombra en su tabla. Marca lo que más se parezca a la idea:</div>
                    ${filas.map(f => `<label class="alin-check"><input type="checkbox" ${estado.tomado.includes(f.texto) ? 'checked' : ''}
                        onchange="alternarTomado(${aIdx}, ${escAlin(JSON.stringify(f.texto))}, this.checked)"> <span><span class="alin-nota">${escAlin(f.tabla)}:</span> ${textoSombraHTML(f.texto)}</span></label>`).join('')
                        || '<div class="alin-nota">Esta tabla aún no tiene otras categorías.</div>'}
                    ${estado.tomado.filter(t => !textos.includes(t)).map(t => `<label class="alin-check"><input type="checkbox" checked
                        onchange="alternarTomado(${aIdx}, ${escAlin(JSON.stringify(t))}, this.checked)"> ${escAlin(t)}</label>`).join('')}
                    ${seguro ? '' : '<div class="alin-nota">Ninguna tabla del Módulo coincide con esta categoría, así que no sé qué columna le corresponde.</div>'}
                    <button class="btn-small" style="width:auto;" onclick="correrColumnas(${escAlin(JSON.stringify(a.nombre))})" title="Si las columnas del Módulo no corresponden a esta sombra">⟳ Correr columnas del Módulo</button>
                    <div style="display:flex; gap:4px; margin-top:4px;">
                        <input type="text" id="alin-propio-${aIdx}" placeholder="Otra cosa que guardes aquí" style="margin:0;" onkeydown="if(event.key==='Enter') agregarTomadoPropio(${aIdx})">
                        <button class="btn-small" style="width:auto;" onclick="agregarTomadoPropio(${aIdx})">+</button>
                    </div>
                </div>`;
            }
        }
        html += `</div>`;
    });

    // Ágora del Templo: todo lo tomado, para componer la imagen
    let tomados = c.anillos.flatMap((a, aIdx) => alineacion.anillos[aIdx].tomado.map(t => ({ categoria: a.nombre, texto: t })));
    html += `<h3>🏛️ Ágora del Templo</h3>
        ${tomados.length ? tomados.map(t => `<div><span class="alin-nota">${escAlin(t.categoria)}:</span> ${textoSombraHTML(t.texto)}</div>`).join('')
            : '<div class="alin-nota">Entra en cada sombra y toma lo que más se parezca a la idea.</div>'}
        <label style="margin-top:8px;">Imagen de «${escAlin(alineacion.idea)}»</label>
        <textarea id="alin-imagen" oninput="alineacion.imagen = this.value" placeholder="Compón con todo lo tomado una imagen extraña, difícil de olvidar">${escAlin(alineacion.imagen)}</textarea>`;

    // Reflexión astral
    let grupos = calcularReflexion();
    html += `<h3>Reflexión astral</h3>
        <label>Tolerancia: ${alineacion.tolerancia}°</label>
        <input type="range" min="1" max="15" step="1" value="${alineacion.tolerancia}" onchange="alineacion.tolerancia = parseInt(this.value)">`;
    html += grupos.length ? grupos.map((gr, i) => `<div class="alin-grupo" style="border-color:${COLORES_REFLEXION[i % COLORES_REFLEXION.length]};">
            <b style="color:${COLORES_REFLEXION[i % COLORES_REFLEXION.length]};">${nombreRumbo(gr.grados)}</b>
            ${gr.puntos.map(p => {
                let a = c.anillos[p.aIdx], cat = categoriaPorNombre(a.nombre);
                let guarda = contenidoDeSombra(cat, p.k).filas.slice(0, 4).map(f => esCeldaImagen(f.texto) ? '' : f.texto.split(':')[0].trim()).filter(Boolean);
                return `<div><span class="alin-nota">${escAlin(a.nombre)}:</span> ${textoSombraHTML(a.customArr[p.k])}
                    ${guarda.length ? `<div class="alin-nota" style="margin-left:8px;">guarda: ${escAlin(guarda.join(', '))}</div>` : ''}</div>`;
            }).join('')}
            <textarea placeholder="Síntesis de esta alineación" oninput="alineacion.sintesis[${gr.grados}] = this.value">${escAlin(alineacion.sintesis[gr.grados] || '')}</textarea>
        </div>`).join('')
        : '<div class="alin-nota">Ninguna sombra queda alineada fuera del eje. Sube la tolerancia o elige otras sombras.</div>';
    document.getElementById('alin-trabajo').innerHTML = html;
}

// Ejes, reflexiones e idea en el centro, dentro de la transformación de la cámara
function dibujarAlineacion() {
    if(!alineacion || !circulos.includes(alineacion.circulo)) return;
    let c = alineacion.circulo, R = Math.max(...c.anillos.map(a => a.radio)) + 50, r0 = c.radioCentral;
    let isPrint = document.body.classList.contains('printing-mode');
    const linea = (grados, color, ancho, rayas) => {
        let ang = (grados - 90) * Math.PI / 180;
        ctx.strokeStyle = color; ctx.lineWidth = ancho / cam.zoom;
        ctx.setLineDash(rayas ? [10 / cam.zoom, 8 / cam.zoom] : []);
        ctx.beginPath(); ctx.moveTo(c.x + Math.cos(ang) * r0, c.y + Math.sin(ang) * r0);
        ctx.lineTo(c.x + Math.cos(ang) * R, c.y + Math.sin(ang) * R); ctx.stroke();
    };
    calcularReflexion().forEach((gr, i) => linea(gr.grados, COLORES_REFLEXION[i % COLORES_REFLEXION.length], 2.5, true));
    linea(alineacion.eje, '#e0b040', 4, false);
    ctx.setLineDash([]);
    ctx.fillStyle = isPrint ? '#ffffff' : '#0a0a0a';
    ctx.beginPath(); ctx.arc(c.x, c.y, r0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e0b040'; ctx.lineWidth = 3 / cam.zoom; ctx.stroke();
    let tam = Math.min(r0 * 0.6, (r0 * 1.7) / Math.max(1, alineacion.idea.length) * 1.6);
    ctx.fillStyle = isPrint ? '#7a5a00' : '#f0d070';
    ctx.font = `bold ${tam}px ${getComputedStyle(document.body).getPropertyValue('--font-magical')}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(alineacion.idea, c.x, c.y);
}

function alineacionAJSON() {
    let c = alineacion.circulo;
    return {
        formato: 'atanor-alineacion', version: 1, idea: alineacion.idea, eje: alineacion.eje,
        circulos: c.anillos.map((a, aIdx) => {
            let en = sombraEnEje(a);
            return { categoria: a.nombre, sombra: en.alineada ? nombreSombra(categoriaPorNombre(a.nombre), en.indice) : null,
                tomado: alineacion.anillos[aIdx].tomado };
        }),
        imagen: alineacion.imagen,
        reflexiones: calcularReflexion().map(gr => ({
            grados: gr.grados,
            sombras: gr.puntos.map(p => ({ categoria: c.anillos[p.aIdx].nombre, sombra: nombreSombra(categoriaPorNombre(c.anillos[p.aIdx].nombre), p.k) })),
            sintesis: alineacion.sintesis[gr.grados] || ''
        }))
    };
}

async function guardarAlineacionJSON() {
    if(!alineacion) { alert('Primero forma el círculo de una idea.'); return; }
    let texto = JSON.stringify(alineacionAJSON(), null, 2) + '\n';
    let nombre = alineacion.idea.replace(/[\\/:*?"<>|]/g, '') + '.json';
    // Donde se pueda, se elige dónde guardarlo (la carpeta Gran Atanor/Alineaciones); si no, se descarga
    if(window.showSaveFilePicker) {
        try {
            let h = await window.showSaveFilePicker({ suggestedName: nombre, types: [{ description: 'Alineación astral', accept: { 'application/json': ['.json'] } }] });
            let w = await h.createWritable(); await w.write(texto); await w.close();
            return;
        } catch(e) { if(e.name === 'AbortError') return; }
    }
    let a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json;charset=utf-8' }));
    a.download = nombre; a.click();
}

function abrirAlineacionDoc(doc) {
    if(doc.formato !== 'atanor-alineacion' || !Array.isArray(doc.circulos)) throw new Error('No tiene el formato "atanor-alineacion".');
    crearAlineacion(doc);
}
function abrirAlineacionGuardada() {
    let i = document.getElementById('alin-guardadas').value;
    if(i === '' || typeof ALINEACIONES === 'undefined') return;
    abrirAlineacionDoc(JSON.parse(JSON.stringify(ALINEACIONES[parseInt(i)])));
}
function abrirAlineacionJSON(input) {
    let archivo = input.files[0];
    if(!archivo) return;
    let lector = new FileReader();
    lector.onload = () => {
        try { abrirAlineacionDoc(JSON.parse(lector.result)); }
        catch(e) { alert('No se pudo abrir la alineación: ' + e.message); }
        input.value = '';
    };
    lector.readAsText(archivo, 'utf-8');
}

// INICIAR
poblarSelectorLibro();
cargarEstadoInicial();
ajustarCanvas();
if(encuadrarAlCargar) encuadrarCirculos();
abrirIdeaDeLaDireccion();
loop();
