# Ciudad de la Memoria

Palacio de la memoria que se recorre en primera persona. Cada tema es un edificio, cada nivel un piso, y
cada piso tiene 4 zonas de 7 elementos (28 por piso).

## Cómo está construido cada edificio

Cada edificio es un anfiteatro circular. Visto desde arriba, cada piso es el círculo del método: 28
posiciones en el sentido del reloj.

- **Referencias:** el 28 está en la entrada, el 7 lo más a la izquierda, el 14 al fondo y el 21 lo más a la
  derecha.
- **Nichos:** cada trío (1-2-3, 4-5-6, 8-9-10, 11-12-13, 15-16-17, 18-19-20, 22-23-24, 25-26-27) tiene su
  nicho, separado por muros bajos. Las cuatro referencias van sueltas entre los nichos.
- **Cuadros:** el de cada elemento cuelga en la pared, detrás de su pedestal. En las cuatro referencias va
  encima de la puerta. El cuadro del enlace de un trío va encima del cuadro del medio de su nicho.
- **Suelo:** en el centro del piso 1 están pintados los números y las letras de las Sombras. En los otros
  pisos, una franja junto a la baranda muestra las posiciones.
- **Pisos de arriba:** el piso 2 es un anillo 6 m más alto y 7 m más ancho que rodea al piso 1, con las
  mismas posiciones. Desde su baranda se ve todo el piso 1. Cada piso nuevo rodea al anterior, y encima de
  todos hay un mirador. Un piso sin elementos muestra pedestales y cuadros vacíos con el número de la
  posición.
- **Subir:** hay una torre en cada referencia. La de la entrada (28), frente a la calle, tiene escaleras y
  ascensor. Las del 7, el 14 y el 21 son de vidrio, solo tienen escaleras y una puerta al jardín. En cada
  piso, un pasillo lleva de cada torre a su referencia.
- **Exterior:** un átomo gigante gira sobre el anfiteatro, y la fachada tiene pintada la tabla periódica.
  Alrededor hay un camino, flores, un seto, árboles y bancas. En las diagonales hay cuatro esculturas: un
  matraz Erlenmeyer, un matraz de fondo redondo, una molécula de agua y una de benceno.

| Archivo | Qué es |
|---|---|
| `ciudad.html` | La ciudad: se abre con doble clic. No hay que tocarlo para agregar contenido. |
| `escenas/`, `fisica/`, `animaciones/`, `interfaz/`, `inicio.js` | El código de la ciudad (Three.js), por partes. Tampoco hay que tocarlo para agregar contenido. |
| `datos/indice.js` | Qué edificios, pisos e imágenes se cargan, y en qué orden. |
| `datos/tabla-periodica/` | `edificio.js` (nombre y color de la fachada) y un archivo por piso: `piso-1.js`, `piso-2.js`, `piso-3.js`. |
| `imagenes/` | Las imágenes guardadas (reducidas a 480 × 640), un archivo por piso. No se editan a mano. |
| `modelos/` | Modelos 3D descargados (un `.js` por modelo) y `licencias.md` con el autor y la licencia de cada uno. No se editan a mano. |
| `herramientas/agregar-modelo.ps1` | Agrega o reemplaza un modelo 3D en `modelos/` y anota su licencia. |
| `herramientas/agregar-imagen.ps1` | Agrega o reemplaza una imagen en `imagenes/`. |
| `herramientas/revisar-datos.mjs` | Revisa los datos y cuenta las cuatro capas de cada piso. |
| `docs/` | Plan de migración, decisiones y registro de cambios. |

## Cómo abrirla

1. Doble clic en `ciudad.html` (Chrome, Edge o Firefox). Necesita internet para cargar Three.js y la física; las
   imágenes ya están guardadas en la carpeta.
2. «Entrar a la ciudad». Los controles:

   | Tecla | Qué hace |
   |---|---|
   | `W A S D` o flechas | caminar |
   | ratón | mirar |
   | `Mayús` | correr |
   | `Espacio` | saltar (las barandas no se pueden saltar) |
   | `C` (mantener) | agacharse |
   | clic o `E` | golpear: los átomos, matraces y cajas de reactivos sueltos salen volando y chocan entre sí, las pilas de cajas se caen y las estatuas de los pedestales se tambalean |
   | `Esc` | pausa |

3. Para cambiar de piso, ve a cualquiera de las cuatro torres por el pasillo de una referencia. En la torre
   de entrada, el ascensor está a la izquierda (dentro: `1`…`9` elige piso, `R` sube, `F` baja). En la
   pausa también se puede saltar directo a cualquier piso, al mirador o al jardín.
4. Al acercarse a un pedestal aparece una tarjeta con la imagen, la descripción y las notas.

Si después de cambiar un archivo de `datos/` la página muestra un error, dice qué archivo es. La consola
(`F12`) indica la línea (casi siempre una coma o unas comillas que faltan). Para revisarlo todo de una vez,
en PowerShell, dentro de la carpeta del proyecto:

```powershell
node "Ciudad de la Memoria/herramientas/revisar-datos.mjs"
```

Lista los errores que impiden cargar y, por cada piso, qué elementos no tienen alguna de las cuatro capas.

## Formato de los datos

Cada archivo de `datos/` es JSON precedido por una línea: `INDICE_CIUDAD =` en el índice y `CIUDAD_DATO =`
en los demás. Esa línea existe porque el navegador no deja leer un `.json` directamente desde el disco; no
la borres.

```text
indice    { nombre, edificios: [{ carpeta, pisos: ["piso-1", …] }], imagenes: ["imagenes/….js"] }
edificio  { nombre, color (fachada) }                    → datos/<carpeta>/edificio.js
piso      { nombre, zonas: [4 zonas], enlaces?: [...] }  → datos/<carpeta>/piso-N.js
zona      { nombre, color (paredes), elementos: [7 elementos] }
elemento  { numero, nombre, simbolo, color, objeto, imagen?, imagenWeb?, escena?, notas?,
            sombra?, tematica?, animal? }
enlace    { elementos: [8, 9, 10], texto, imagen?, imagenWeb? }
```

- `objeto`: el objeto o la escena en palabras. Sale en la tarjeta.
- `imagen`: la clave de una imagen guardada en `imagenes/` (por ejemplo `"28-niquel"`). Se pinta en el
  cuadro de la pared y sale en la tarjeta. También acepta un enlace web: entonces solo sale en la tarjeta.
- `imagenWeb`: el enlace original, solo como referencia. Se usa si la clave no está en `imagenes/`.
- `escena`: lo que se construye en 3D sobre el pedestal, como una lista de piezas. Si está vacía, el
  pedestal muestra solo el nombre y «escena por construir».
- `notas`: `{ "episodica": "", "emocional": "", "instrumental": "" }`.
- El lugar de un elemento depende de su orden en el piso, no de su número. La zona 1 ocupa las posiciones
  1 a 7, la zona 2 de 8 a 14, y así. Dentro de cada zona, los elementos 1.º a 3.º van al primer nicho, del
  4.º al 6.º al segundo, y el 7.º es la referencia del lado.
- Cada `enlace` se cuelga con marco dorado encima del cuadro del medio de su nicho. Si sus elementos no
  están en el mismo nicho, se cuelga encima del último.

### Piezas para `escena`

Cada pieza se apoya con su base en `pos` (`[0,0,0]` es el centro de la tapa del pedestal; hay unos 1,3 m de
ancho y 1,7 m de alto). Todas aceptan `color` (por defecto, el del elemento), `pos: [x,y,z]`,
`rot: [grados x, grados y, grados z]`, `escala` (un número o `[x,y,z]`) y `material`: `"mate"`, `"metal"`,
`"brillante"` o `"vidrio"`.

Cualquier pieza también acepta `movimiento`, para darle vida: `"respirar"`, `"flotar"`, `"girar"`,
`"balancear"` o `"saltar"`, y `velocidad` (1 es la normal). Por ejemplo, el koala del níquel lleva
`"movimiento": "respirar"`.

| `tipo` | Campos propios |
|---|---|
| `cubo` | `tam: [ancho, alto, fondo]` |
| `esfera` | `radio` |
| `cilindro` | `radio`, `radioArriba`, `alto` |
| `cono` | `radio`, `alto` |
| `toro` | `radio`, `grosor` |
| `fuente` | `colorPiedra` (el agua usa `color`) |
| `personaje` | estatua de museo con un brazo en alto (por defecto `metal`) |
| `koala` | `colorClaro` (barriga y orejas) |
| `monedas` | `cantidad`, `radio` |
| `llama` | `color2` (llamas interiores) |
| `cristal` | cristal que gira despacio |
| `modelo` | un modelo 3D descargado: `nombre` (su clave en `modelos/`), `alto` y `ancho` en metros (por defecto 1,3), `pose` (una animación del modelo para dejarlo quieto en esa postura) o `animacion` (para repetirla sin parar, con `velocidad`); con `color` o `material` se repinta de un solo color |
| `chorro` | chorro de agua con gotas que caen: `alto`, `radio` |
| `figura` | persona de 1,3 m: `falda`, `pantalon`, `piel`, `cabello`, `trenza`, `brazos` (`"abajo"`, `"arriba"`, `"adelante"`, `"jarra"`), `capa`, `sombrero`, `gorro` (cono), `casco`, `cuernos`, `gema` (en la frente), `pecho` (luz en el pecho), `sinPiernas` |
| `cuadrupedo` | animal de cuatro patas: `orejas` (`"puntiagudas"`, `"redondas"`, `"largas"`), `cuernos`, `cola` (`"larga"`, `"corta"`, `"gruesa"`), `colorCola`, `crin`, `cuello: "largo"`, `alas`, `collar`, `hocico`, `largo` |
| `ave` | `pico`, `cresta`, `alas`, `alasAbiertas`, `colaLarga`, `colorCola` |
| `serpiente` | enroscada con la cabeza en alto: `capucha` (cobra), `color2` (manchas que brillan) |
| `lagarto` | iguana o dragón de Komodo: `cresta` |
| `canguro`, `tortuga`, `rana`, `pulpo` | el pulpo acepta `fuego` |
| `avispas` | enjambre que vuela en círculos: `cantidad` |
| `carro` | `estilo`: `"carro"`, `"carreras"`, `"jeep"` o `"limusina"` |
| `tren`, `avion`, `bicicleta` | el tren acepta `cruz` |
| `guitarra`, `tanque`, `sombrilla`, `balanza`, `bombilla`, `banano`, `huevo`, `rifle`, `espada`, `volcan`, `estanque`, `pila`, `mesa`, `motor`, `espejo`, `estrella`, `viga` | objetos. `tanque` acepta `acostado`; `sombrilla`, `luz`; `espada` y `viga`, `largo`; `volcan`, `humo` (color) |
| `humo`, `burbujas`, `lluvia` | efectos animados |

Las personas, los animales y los vehículos miran hacia el frente del pedestal. Usa `rot: [0, 90, 0]` para
girarlos hacia la izquierda de quien mira y `rot: [0, -90, 0]` hacia la derecha.

Ejemplo (Níquel):

```json
"escena": [
  { "tipo": "koala", "material": "metal" },
  { "tipo": "monedas", "color": "#d4af37", "cantidad": 16 }
]
```

## Cómo agregar un piso

1. Copia `datos/tabla-periodica/piso-3.js` como `piso-4.js` y cambia su `nombre`. Tiene la forma vacía:
   4 `zonas` con `"elementos": []`.
2. En `datos/indice.js`, agrega `"piso-4"` a la lista `pisos` del edificio (con una coma después del
   anterior).
3. Guarda y recarga la página. Aparece un anillo nuevo alrededor del último piso, con las mismas
   posiciones. Las escaleras, el ascensor y el mirador suben solos.

Para agregar un **edificio**, crea una carpeta en `datos/` con su `edificio.js` (`nombre` y `color`) y sus
pisos, y agrégala a `edificios` en `datos/indice.js`. Aparece más allá, en la misma calle. Una zona puede
tener menos de 7 elementos y un piso menos de 4 zonas.

## Cómo agregar un modelo 3D

Prefiere modelos con licencia CC0 (poly.pizza, Kenney, Quaternius). Los CC-BY sirven, pero hay que citar al
autor; la portada lo hace sola con lo que anota la herramienta.

1. Descarga el modelo en formato `.glb` (glTF binario). Debe pesar menos de 1 MB.
2. En PowerShell, dentro de esta carpeta:

   ```powershell
   .\herramientas\agregar-modelo.ps1 -Modelo "C:\ruta\gato.glb" -Clave "gato" -Titulo "Cat" -Autor "Quaternius" -Fuente "https://poly.pizza/m/…" -Licencia "CC0"
   ```

   Crea `modelos/gato.js` y anota la fila en `modelos/licencias.md`. `-Licencia` acepta `CC0`, `CC-BY 3.0`
   o `CC-BY 4.0`.
3. Agrega `"modelos/gato.js"` a la lista `modelos` de `datos/indice.js` (el script te avisa si falta).
4. En la escena del elemento usa `{ "tipo": "modelo", "nombre": "gato", "alto": 0.8 }` y recarga.

Ejemplo (Cobalto): `{ "tipo": "modelo", "nombre": "hombre", "animacion": "HumanArmature|Man_Idle",
"velocidad": 0.5, "material": "metal", "alto": 1.6 }` pinta al hombre de Quaternius del azul del cobalto,
como estatua que respira despacio. Con `"pose"` en vez de `"animacion"` quedaría quieta. Si pides una
animación que el modelo no tiene, la portada te dice cuáles tiene.

## Cómo agregar una imagen

1. Guarda la imagen en el computador (JPG o PNG, cualquier tamaño).
2. En PowerShell, dentro de esta carpeta (`Ciudad de la Memoria`):

   ```powershell
   .\herramientas\agregar-imagen.ps1 -Imagen "C:\ruta\cobre.jpg" -Clave "29-cobre" -Archivo "tabla-periodica-piso-2"
   ```

   La reduce, la guarda en `imagenes/tabla-periodica-piso-2.js` y reemplaza la anterior si la clave ya
   existía. Si ese archivo es nuevo, el script te avisa que lo agregues a `imagenes` en `datos/indice.js`.
3. En el archivo del piso, pon en el elemento `"imagen": "29-cobre"` y recarga la página.

Si PowerShell no deja correr el script, usa:
`powershell -ExecutionPolicy Bypass -File .\herramientas\agregar-imagen.ps1 -Imagen "..." -Clave "..." -Archivo "..."`.

## Lo que falta completar (piso 1)

Los 28 elementos ya tienen nombre, símbolo, color, Sombra, temática, animal, descripción, imagen y escena
3D, tomados del documento «Icosióctada: Círculo 1 de la tabla periódica». Cada escena resume la imagen
oficial con piezas: el personaje (hombre si el número es impar, mujer si es par), su animal y su objeto.

1. **`notas`** de los 28: episódica, emocional e instrumental (el documento no trae «Capas» para el
   primer nivel).
2. **`color`**: revisa que el color de cada elemento sea el que asocias con él.
3. **`escena`**: ajusta las que no se parezcan a tu imagen (posición, tamaño, color o piezas).

Las 28 imágenes y las 8 de los enlaces ya están guardadas en `imagenes/tabla-periodica-piso-1.js`. Cuando
cambies una en openart.ai, vuelve a agregarla con la misma clave.

## Piso 2 (del 29 al 56)

Del 29 al 42 ya están, tomados del segundo nivel del documento: nombre, símbolo, Sombra (letra del
animal), animal, descripción, color, escena 3D y, cuando el documento las trae, las capas en `notas`. Los
cuatro enlaces (29-30-31, 32-33-34, 36-37-38 y 39-40-41) están en `enlaces`. El 35 y el 42 son
referencias.

Lo que falta:

1. **Capas del 29 (Cobre):** el documento no las trae; las otras 13 están completas.
2. **Imágenes del 29 al 42 y de sus enlaces:** el documento todavía no tiene enlaces a imágenes. Cuando
   las tengas, agrégalas con `herramientas/agregar-imagen.ps1 … -Archivo "tabla-periodica-piso-2"` y pon
   la clave en `imagen`.
3. **Del 43 al 56:** solo tienen número, nombre y símbolo; el pedestal dice «escena por construir».

## Piso 3 (vacío)

Existe con sus 4 zonas y `"elementos": []`. Para llenarlo, escribe los elementos en el orden de sus
posiciones dentro de cada zona: el primero de la zona 1 es la posición 1 (el 57). Puedes dejar huecos con
`null` (por ejemplo `[null, null, { … }]`); los `enlaces` se agregan igual que en el piso 1.
