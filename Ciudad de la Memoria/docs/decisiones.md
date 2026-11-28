# Decisiones de diseño

Cada decisión dice qué se eligió, por qué y qué se descartó. Las más recientes van arriba.

## 2026-11-28 · Animaciones: las del modelo y movimientos reutilizables

**Qué:**
- La pieza `modelo` acepta `animacion` (repite una animación propia del modelo, a la `velocidad` dada) además
  de `pose` (la deja quieta). Cada copia empieza en un momento distinto de la animación.
- Cualquier pieza (también un modelo) acepta `movimiento`: `respirar`, `flotar`, `girar`, `balancear` o
  `saltar`, definidos en `animaciones/movimientos.js` (`MOVIMIENTOS`). Oscilan alrededor de la `pos`, `rot` y
  `escala` que la pieza ya tiene, con una fase al azar para que no se muevan todos a la vez.
- Nueva pieza `chorro` (agua con gotas en abanico) para fuentes que no traen agua animada.
**Por qué así:** de los tres modelos, solo el hombre de Quaternius trae animaciones. Los movimientos
reutilizables dan vida a lo que no las trae sin buscar modelos animados para todo.
**Aplicado a:** hidrógeno (fuente + chorro), cobalto (estatua con «Man_Idle» a media velocidad, como si
respirara) y níquel (el koala respira). Siguiendo el documento de arquitectura, se animaron pocos objetos;
el resto de escenas puede usar `movimiento` cuando el usuario quiera.
**Pruebas:** la prueba de los modelos comprueba que los huesos de la estatua cambian con el tiempo. La de
física ya no exige alturas exactas tras el golpe (variaban según la velocidad del equipo): exige que las cajas
se desplacen más de medio metro y que ninguna atraviese el suelo.

## 2026-11-28 · Modelos 3D externos guardados en `.js`

**Qué:** `herramientas/agregar-modelo.ps1` convierte un `.glb` en `modelos/<clave>.js` (base64, con
título, autor, fuente y licencia) y anota una fila en `modelos/licencias.md`. Rechaza archivos de más de
1 MB. `datos/indice.js` nombra los modelos en «modelos». La pieza `{ "tipo": "modelo", "nombre": … }` los
lee con `GLTFLoader` (por el mapa de importación), los ajusta a `alto` y `ancho` y los apoya centrados en el
pedestal. `pose` deja quieto un modelo con esqueleto en una postura de sus animaciones, y `color` o
`material` lo repintan de un solo color.
**Primeros modelos (aprobados uno por uno por el usuario):**

| Clave | Modelo | Autor | Licencia | Peso | Uso |
|---|---|---|---|---|---|
| fuente | Fountain | Isa Lousberg | CC0 | 84 KB | 1 Hidrógeno |
| hombre | Man | Quaternius | CC0 | 482 KB | 27 Cobalto, en metal azul y pose «Man_Standing» |
| koala | Koala | Poly by Google | CC-BY 3.0 | 39 KB | 28 Níquel, con las monedas de piezas |

**Licencias:** se prefirió CC0. No había ningún koala CC0 en poly.pizza; el usuario eligió el de Poly by
Google (CC-BY 3.0). Los CC-BY se citan en la portada (`creditosModelos()`), además de `modelos/licencias.md`.
**Búsqueda:** el buscador web no indexa poly.pizza; los candidatos salieron de leer sus páginas de búsqueda.
Las páginas no dan el peso ni los triángulos: se midieron después de descargar (fuente ≈ 1.650 triángulos,
hombre ≈ 1.850, koala ≈ 550).

## 2026-11-28 · Física real (cannon-es 0.20) solo para los objetos sueltos

**Qué:** los átomos, matraces y cajas de reactivos son cuerpos de cannon-es, que llega por el mismo mapa de
importación que Three.js y queda en `window.CANNON`. El jugador conserva su control propio (escaleras,
ascensor, barandas). `fisica/objetos.js` arma el mundo físico en `iniciarFisica()`, llamado al final de
`inicio.js`, copiando de `colisiones` los obstáculos que empiezan por debajo de 2,4 m: cajas, tramos de
muro, pedestales y troncos (cilindros); los muros curvos se aproximan con tramos rectos de un metro. Son unos
475 cuerpos.
**Por qué así:** pasar al jugador a la librería complicaba las escaleras y el ascensor sin ayudar a recordar
(decisión aprobada en el plan).
**Cuidado:** con `SAPBroadphase` (necesaria para que 475 cuerpos fijos no pesen), la posición y el giro de
un cuerpo fijo se dan **al crearlo** (`new CANNON.Body({ position, quaternion })`). Si se cambian después,
los choques contra él no se detectan: un átomo atravesaba pedestales y muros.
**Límite:** el mundo físico tiene un solo suelo, a ras de tierra. Hoy todos los objetos sueltos están en el
jardín o en el piso 1; si se ponen objetos en pisos altos, hay que agregar sus suelos.
**Rendimiento:** los mismos cuadros por segundo que sin física en la prueba sin tarjeta gráfica (unos 12).

## 2026-11-28 · Three.js 170 por mapa de importación

**Qué:** Three.js pasó de la versión 128 (cdnjs, script clásico) a la 170
(`cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js`). Un mapa de importación en `ciudad.html`
dice dónde está `three` y `three/addons/`; un módulo pequeño lo deja en `window.THREE` y avisa con el
evento `three-listo`. El cargador espera ese aviso (hasta 30 segundos) antes de cargar el código.
**Por qué:** la 128 ya no se mantiene, y los cargadores de modelos modernos (ronda 5) y la física con
cannon-es (ronda 4) necesitan la forma de módulos.
**Ajustes que exigió:**
- Las luces usan unidades físicas desde la 155: se multiplicaron por π para conservar el brillo.
- Las texturas con colores (letreros, cuadros, imágenes, círculo pintado, tabla de la fachada) se marcan
  como `SRGBColorSpace`; sin eso se ven deslavadas.
**Resultado:** la ciudad se ve casi igual; las partes en sombra tienen un poco más de contraste.
**Para cambiar de versión:** cambia el número en las dos líneas del mapa de importación; antes de la 171
`three.module.min.js` no depende de otros archivos.

## 2026-11-28 · El código, repartido en scripts clásicos que comparten nombres

**Qué:** el código que estaba dentro de `ciudad.html` pasó a 18 archivos en `escenas/`, `fisica/`,
`animaciones/`, `interfaz/` e `inicio.js`. `ciudad.html` los carga uno por uno, en el orden de la lista
`CODIGO`, después de los datos.
**Cómo se comunican:** en los scripts clásicos, lo que se declara en el primer nivel (`const`, `let`,
`function`) se comparte con los scripts que se cargan después. Por eso:
- no se pueden repetir nombres entre archivos;
- un archivo solo puede **usar al cargarse** lo que declararon los anteriores. Las funciones pueden nombrar
  cosas de archivos posteriores, porque se llaman después;
- todo lo que se ejecuta al cargar (armar los edificios, la calle y la portada, y empezar el bucle) va en
  `inicio.js`, el último.
**Por qué no módulos:** el navegador bloquea los módulos locales al abrir desde el disco (ver abajo).
**Errores:** si un archivo de código falla al cargarse, la página dice cuál y en qué línea.

## 2026-11-28 · Datos repartidos en `datos/` con un índice

**Qué:** cada piso es un archivo (`datos/<edificio>/piso-N.js`) y `datos/indice.js` dice qué se carga y en
qué orden. Las imágenes van en `imagenes/`, un archivo por piso.
**Por qué:** un solo archivo con todo crecía sin control. Agregar un piso ahora es crear un archivo y
nombrarlo en el índice, sin tocar código.
**Formato:** la primera línea de cada archivo de datos es `CIUDAD_DATO =` y el resto es JSON puro. El
cargador lee los archivos uno por uno y toma ese valor. Si un archivo tiene un error de escritura, la página
dice cuál es.

## 2026-11-28 · La página se sigue abriendo desde el disco

Se probó en Chromium abriendo una página desde el disco (`file://`), sin servidor:

| Prueba | Resultado |
|---|---|
| Three.js 170 y cannon-es desde un CDN, con un mapa de importación | Funciona |
| Scripts clásicos locales cargados uno por uno desde un índice | Funciona |
| Física: una pelota cae y queda en reposo | Funciona |
| Modelo glTF guardado en base64 dentro de un `.js`, leído sin pedirlo al disco | Funciona |
| Módulos ES locales (`import './escenas/x.js'`) | **Bloqueado** (el navegador rechaza el origen `null`) |
| Leer `.json` o `.glb` del disco con `fetch` | **Bloqueado** |

**Consecuencias:** código propio en scripts clásicos; datos, imágenes y modelos como `.js`; librerías
externas por CDN. Se descartó exigir un servidor local porque el usuario no quiere instalar ni arrancar nada.

## 2026-11-28 · Pruebas en el Playwright del repositorio

**Qué:** la prueba de la ciudad es `tests/e2e/ciudad.spec.ts`, no una carpeta `/pruebas` propia.
**Por qué:** el repositorio ya tiene Playwright configurado y la integración continua ya lo corre.

## 2026-11-28 · Agentes con prefijo `ciudad-`

**Qué:** `ciudad-arquitecto`, `ciudad-probador`, `ciudad-guardian-metodologia` y `ciudad-gestor-datos` en
`.claude/agents/`. Los otros ocho del documento de arquitectura se crean cuando su ronda llegue.
**Por qué:** ya existen `arquitecto` y `tester` para Atanor. Empezar con pocos agentes sigue la advertencia
del propio documento.

## 2026-11-28 · Recomendaciones aprobadas para las rondas siguientes

- **Física:** cannon-es solo para los objetos sueltos y los golpes. El jugador conserva su control (escaleras
  y ascensor incluidos).
- **Modelos 3D:** estilo low poly con licencia CC0 (Kenney, Quaternius, Poly Pizza), reutilizados con otros
  colores. Cada descarga se pide antes.
