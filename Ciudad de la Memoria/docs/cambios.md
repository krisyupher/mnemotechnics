# Registro de cambios

## Ronda 0 · 2026-11-28 · Reglas y equipo

- `CLAUDE.md` de la ciudad con las reglas permanentes (Parte 2 del documento de arquitectura).
- Agentes en `.claude/agents/`: `ciudad-arquitecto`, `ciudad-probador`, `ciudad-guardian-metodologia` y
  `ciudad-gestor-datos`.
- `docs/plan-de-migracion.md` y `docs/decisiones.md`.
- La ciudad no cambió.

## Ronda 1 · 2026-11-28 · Datos repartidos por piso

- `datos-ciudad.js` se repartió en `datos/indice.js`, `datos/tabla-periodica/edificio.js` y un archivo por
  piso (`piso-1.js`, `piso-2.js`, `piso-3.js`). Se comprobó que la ciudad arma exactamente los mismos
  datos que antes.
- `imagenes.js` pasó a `imagenes/tabla-periodica-piso-1.js` (las 36 imágenes).
- `agregar-imagen.ps1` pasó a `herramientas/` y ahora recibe `-Archivo` (qué archivo de `imagenes/`).
- `ciudad.html` carga los datos desde el índice. Si un archivo tiene un error de escritura, la página dice
  cuál.
- Nuevo `herramientas/revisar-datos.mjs`: errores de datos y conteo de las cuatro capas por piso.
- Nueva prueba `tests/e2e/ciudad.spec.ts` (4 pruebas): carga, ir a un piso y ver la tarjeta, aviso de
  archivo roto y revisor sin errores.
- La ciudad se ve igual.

## Ronda 2 · 2026-11-28 · Código dividido en carpetas

- `ciudad.html` pasó de unas 1.600 líneas a 130: queda la página, los estilos y el cargador.
- El código está en 18 archivos: `escenas/` (medidas, mundo, formas, piezas, cuadros, tabla periódica,
  torres, edificio, exterior, calle), `fisica/` (jugador, objetos), `animaciones/` (brazo, bucle),
  `interfaz/` (texto, controles, HUD) e `inicio.js`.
- El código no se reescribió: se cortó por secciones. Los tres bloques que se ejecutaban al cargar (armar
  los edificios, la calle y la portada) pasaron a `inicio.js`, y la calle y la portada quedaron como
  funciones (`construirCalle`, `prepararPortada`).
- `revisar-datos.mjs` lee ahora las piezas de `escenas/piezas.js`.
- Comprobado: los mismos datos, las 4 pruebas, y el recorrido completo (torre del fondo, escaleras, pasillo
  al piso 2, salto, golpe, baranda y mirador). La ciudad se ve igual.

## Ronda 3 · 2026-11-28 · Three.js 128 → 170

- `ciudad.html` carga Three.js 170 desde jsdelivr con un mapa de importación; el código sigue en scripts
  clásicos y usa `window.THREE`.
- Luces multiplicadas por π (`escenas/mundo.js`) y texturas marcadas como sRGB (`interfaz/texto.js`,
  `escenas/edificio.js`, `escenas/tabla-periodica.js`, `escenas/cuadros.js`).
- Fotos de antes y después de cinco vistas (calle, aérea, piso 1, níquel y mirador): casi iguales, con
  algo más de contraste en las sombras.
- Comprobado: las 4 pruebas (ahora también verifican la versión 170) y el recorrido completo.

## Ronda 4 · 2026-11-28 · Física con cannon-es para los objetos sueltos

- cannon-es 0.20 se carga con Three.js por el mapa de importación; si no carga, la página lo dice.
- `fisica/objetos.js` reescrito: mundo físico con suelo, los obstáculos bajos copiados de `colisiones` y
  un cuerpo por objeto. Los golpes (`animaciones/brazo.js`) y los empujones al caminar dan impulsos reales.
- Nuevas cajas de reactivos apilables: una pila de 3 en el camino del jardín (diagonal entre el 28 y el 7)
  y una de 2 en el piso 1.
- Comprobado: las pilas se quedan quietas hasta el golpe y se caen con él; un átomo lanzado contra un
  pedestal rebota; el recorrido completo sigue igual; los mismos cuadros por segundo.
- Nueva prueba en `tests/e2e/ciudad.spec.ts` (ahora son 5): la pila se cae y el átomo rebota.

## Ronda 5 · 2026-11-28 · Modelos 3D reales para el hidrógeno, el cobalto y el níquel

- Tres modelos de poly.pizza, aprobados por el usuario: la fuente de Isa Lousberg (CC0), el hombre de
  Quaternius (CC0) y el koala de Poly by Google (CC-BY 3.0). Pesan 84, 482 y 39 KB.
- Nueva herramienta `herramientas/agregar-modelo.ps1` y registro `modelos/licencias.md`.
- Nueva pieza `modelo` (`escenas/piezas.js`) y lista «modelos» en `datos/indice.js`. El cargador lee los
  modelos después de las imágenes; `GLTFLoader` llega por el mapa de importación.
- El hidrógeno muestra la fuente, el cobalto una estatua de metal azul parada (pose «Man_Standing») y el
  níquel el koala entre sus monedas.
- La portada muestra los créditos de los modelos CC-BY.
- `revisar-datos.mjs` avisa si una escena pide un modelo que no está en el índice.
- Nueva prueba (ahora son 6): los modelos cargan desde el disco y la portada da el crédito del koala. La
  prueba de física aceptaba antes solo cajas en el suelo; ahora acepta una caja sobre otra (fallaba a veces).

## Ronda 6 · 2026-11-28 · Animaciones de los modelos

- Pieza `modelo`: nuevo campo `animacion` (con `velocidad`) para repetir una animación del modelo.
- Nuevo `animaciones/movimientos.js`: el campo `movimiento` (respirar, flotar, girar, balancear, saltar)
  sirve para cualquier pieza o modelo.
- Nueva pieza `chorro`.
- Hidrógeno: la fuente vuelve a tener agua que cae. Cobalto: la estatua repite «Man_Idle» a media velocidad.
  Níquel: el koala respira.
- `revisar-datos.mjs` avisa si un `movimiento` no existe.
- Pruebas: 6, estables en tres corridas seguidas; misma velocidad (unos 12 cuadros por segundo sin tarjeta
  gráfica).

## Ronda 7 en adelante · pendiente · Más modelos, de a uno

Reemplazar piezas por modelos donde ayude a recordar (personas, animales, vehículos), con tu aprobación para
cada descarga. Agentes que faltan del documento (Diseñador del mundo, Artista 3D, Animador, Ingeniero de
física, Diseñador de interacción, Especialista en rendimiento, Revisor de código, Documentador): se crean
cuando su trabajo llegue.
