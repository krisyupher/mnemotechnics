# Ciudad de la Memoria

## Qué es
Herramienta personal de estudio: un palacio de la memoria en 3D que se recorre en el navegador (Three.js).
Cada edificio es un tema, cada piso un nivel, y cada piso tiene 4 zonas de 7 elementos (28). Se abre con
doble clic en `ciudad.html`, sin servidor. Todo el texto, los nombres y los comentarios van en español.

## Principios
1. **El contenido vive en `datos/`, nunca dentro del código.** Agregar un piso o un edificio es agregar datos.
2. **El usuario no quiere aprender tecnología:** explica en lenguaje simple, sin abreviaturas, y propón antes
   de cambiar. Antes de cambiar mucho código, presenta el plan en pasos cortos y espera su visto bueno.
3. **Siempre queda una versión que funciona.** Los cambios grandes se hacen en rondas pequeñas
   (`docs/plan-de-migracion.md`) y se anotan en `docs/cambios.md`.
4. **Memorizar es recorrer y recordar, no decorar.** Si una mejora visual no ayuda a recordar, dilo.
5. **Nunca inventes recuerdos personales.** La capa episódica solo la escribe el usuario. Si falta un dato,
   el pedestal queda vacío con su nombre.
6. **Todo modelo 3D externo lleva su licencia registrada** en `modelos/licencias.md`. Cada descarga se le
   pide antes al usuario, con nombre, fuente, licencia y peso.

## Límites técnicos (comprobados; ver `docs/decisiones.md`)
- La página se abre desde el disco (`file://`). Por eso:
  - los datos y las imágenes son JSON dentro de archivos `.js` (el navegador no deja leer `.json` del disco);
  - el código propio va en scripts clásicos, nunca en módulos locales (el navegador los bloquea). Sus
    declaraciones de primer nivel se comparten entre archivos, así que **no repitas nombres** y respeta el
    orden de `CODIGO` en `ciudad.html`: lo que se ejecuta al cargar (no solo se declara) va en `inicio.js`;
  - los modelos 3D se guardan convertidos a `.js` (base64), como las imágenes.
- Three.js 170 se carga de internet (jsdelivr) con el mapa de importación de `ciudad.html` y queda en
  `window.THREE`. Las librerías nuevas se agregan igual: una entrada en el mapa y el módulo que las deja en
  `window`. Las luces usan unidades físicas y toda textura con colores lleva `colorSpace = THREE.SRGBColorSpace`.
- cannon-es llega igual (`window.CANNON`). Los cuerpos fijos se crean con su `position` y `quaternion` en el
  constructor: si se cambian después, `SAPBroadphase` no detecta choques contra ellos.

## Dónde está cada cosa
| Ruta | Qué es |
|---|---|
| `ciudad.html` | Página, estilos y cargador: lee `datos/`, luego el código en el orden de `CODIGO` |
| `escenas/` | Medidas, mundo, formas, piezas, cuadros, torres, edificio, exterior, calle |
| `fisica/` | Jugador, suelo y colisiones (control propio); objetos sueltos con cannon-es (`iniciarFisica()`) |
| `animaciones/` | Movimientos reutilizables (`MOVIMIENTOS`) y mezcladores de modelos; brazo y golpes; bucle de cada cuadro |
| `interfaz/` | Texto pintado, controles y portada, tarjeta y avisos |
| `inicio.js` | Arranque: arma la ciudad con los datos y empieza el bucle |
| `datos/indice.js` | Qué edificios, pisos e imágenes se cargan y en qué orden |
| `datos/<edificio>/edificio.js`, `piso-N.js` | El contenido de estudio |
| `imagenes/*.js` | Imágenes guardadas (se agregan con `herramientas/agregar-imagen.ps1`) |
| `modelos/*.js`, `modelos/licencias.md` | Modelos 3D (base64) y su registro de licencias; se agregan con `herramientas/agregar-modelo.ps1` (tope 1 MB) |
| `herramientas/revisar-datos.mjs` | Revisa los datos (campos, 7 por zona, 28 por piso) y las cuatro capas |
| `docs/` | Plan de migración, decisiones y registro de cambios |
| `LEEME.md` | Guía para el usuario: cómo abrir, el formato de los datos, cómo agregar pisos |

La prueba automática está en `tests/e2e/ciudad.spec.ts` (Playwright del repositorio).

## Flujo de trabajo
Para cada tarea: `ciudad-arquitecto` planifica, se construye, `ciudad-probador` verifica,
`ciudad-guardian-metodologia` revisa el contenido y `ciudad-gestor-datos` valida los datos.
Después de cambiar datos, corre `node "Ciudad de la Memoria/herramientas/revisar-datos.mjs"`.

## Estilo de respuesta
Párrafos cortos, listas numeradas para pasos, lo importante en negrita.
