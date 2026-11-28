# Plan de migración de la Ciudad de la Memoria

Propuesta del Arquitecto para aplicar el documento «Ciudad de la memoria: arquitectura y equipo de agentes».
**No se ha cambiado nada todavía:** cada ronda empieza solo con tu visto bueno, y al final de cada una la
ciudad sigue funcionando con doble clic.

## Lo que se comprobó antes de proponer

Se armó una página de prueba y se abrió desde el disco (doble clic, sin servidor) en Chromium:

| Prueba | Resultado |
|---|---|
| Three.js moderno (versión 170) y la librería de física cannon-es, cargados de internet con un «mapa de importación» | Funciona |
| Archivos de datos de varias carpetas, cargados uno por uno desde un índice | Funciona |
| Una pelota con gravedad real que cae y se queda en el suelo | Funciona |
| Un modelo 3D guardado dentro de un archivo `.js` (en texto base64) y leído sin pedirlo al disco | Funciona |
| El código propio repartido en «módulos» locales (la forma moderna de dividir el código) | **No funciona:** el navegador lo bloquea al abrir desde el disco |

Esto decide tres cosas del plan:

1. **El código se divide en carpetas, pero como scripts clásicos**, no como módulos. Para ti no cambia nada.
2. **Los datos siguen en archivos `.js` con JSON adentro**, uno por piso. El navegador no deja leer `.json`
   desde el disco.
3. **Los modelos 3D se guardan convertidos a `.js`**, igual que las imágenes en `imagenes/`.

## Qué se conserva

- El diseño del edificio: el anfiteatro circular, el 28 en la entrada, los nichos por trío, las cuatro torres,
  la baranda para ver los pisos de abajo y el mirador.
- Todos tus datos: los 42 elementos con descripción, capas, escenas, imágenes y enlaces. Solo cambian de
  archivo.
- Los controles (caminar, correr, saltar, agacharse, golpear), el ascensor, el exterior químico y la
  herramienta `agregar-imagen.ps1`.
- Las escenas hechas con piezas: siguen como respaldo de cualquier elemento que todavía no tenga modelo real.

## Arquitectura propuesta

```text
Ciudad de la Memoria/
  ciudad.html            solo carga las librerías y el índice; no tiene lógica
  CLAUDE.md              reglas permanentes (Parte 2 del documento)
  datos/
    indice.js            lista de archivos a cargar; agregar un piso = agregar una línea aquí
    ciudad.js            nombre de la ciudad y lista de edificios
    tabla-periodica/
      edificio.js        nombre, color de fachada
      piso-1.js, piso-2.js, piso-3.js
  imagenes/
    tabla-periodica-piso-1.js, …
  modelos/
    licencias.md         autor, fuente, licencia y fecha de cada modelo
    koala.js, fuente.js, …           modelos convertidos a .js
  escenas/               edificio, pisos, nichos, pedestales, torres, jardín, piezas
  fisica/                mundo físico, jugador, objetos sueltos
  animaciones/           movimientos reutilizables y animaciones de los modelos
  interfaz/              portada, tarjeta, letreros, mapa
  docs/
    decisiones.md        por qué se hizo cada cosa
    cambios.md           registro de cada ronda
  herramientas/
    agregar-imagen.ps1
    agregar-modelo.ps1   convierte un .glb en un .js de /modelos
    revisar-datos.mjs    el Gestor de datos y el Guardián: revisa los datos y avisa qué falta
```

Dos diferencias con el documento, y por qué:

1. **Las pruebas automáticas van en `tests/e2e/ciudad.spec.ts`**, con el Playwright que el repositorio ya
   tiene y que la integración continua ya corre. Una carpeta `/pruebas` aparte duplicaría esa
   configuración.
2. **Los agentes llevan el prefijo `ciudad-`** porque ya existen `arquitecto` y `tester` para Atanor.

## Decisiones técnicas recomendadas

**Física.** Hoy la ciudad tiene una física hecha a mano: gravedad del salto, choques contra muros,
escaleras, ascensor y objetos que ruedan. Funciona bien para caminar. Una librería (cannon-es) aporta
choques reales entre objetos, rebotes y pilas que se caen.
**Recomendación:** usarla para los objetos sueltos y las reacciones a los golpes, y dejar al jugador con su
control actual. Pasar al jugador a la librería complica las escaleras y el ascensor sin ayudar a recordar.

**Three.js.** Pasar de la versión 128 a la 170. Hace falta para los modelos modernos y para la física, y
cambia cómo se calculan las luces, así que habrá una ronda solo para ajustar colores.

**Modelos 3D.** Fuentes con licencia libre: Kenney (CC0), Quaternius (CC0) y Poly Pizza (CC0 o CC-BY).
**Recomendación:** estilo «low poly» CC0, porque es uniforme y no obliga a citar autores. Ser realista:
84 modelos distintos no es viable. Lo práctico es un juego pequeño de modelos que se repiten con otro
color: una persona, una docena de animales y unos pocos vehículos. Las piezas actuales quedan para los
objetos. Cada descarga te la pido antes, con nombre, fuente, licencia y peso.

## Rondas de migración

Cada ronda termina con la ciudad funcionando, las pruebas pasando y una nota en `docs/cambios.md`.

| Ronda | Qué se hace | Qué ves tú | Agentes |
|---|---|---|---|
| 0 | `CLAUDE.md` de la ciudad, los 4 agentes iniciales y `docs/decisiones.md` | Nada cambia en la ciudad | Arquitecto, Documentador |
| 1 | Los datos pasan a `datos/` (un archivo por piso) y las imágenes a `imagenes/`; `revisar-datos.mjs`; primera prueba automática | Nada cambia; recibes el informe de capas | Gestor de datos, Guardián, Probador |
| 2 | `ciudad.html` se divide en `escenas/`, `fisica/`, `interfaz/` y `animaciones/` | Nada cambia | Arquitecto, Probador, Revisor |
| 3 | Three.js 128 → 170 y ajuste de luces y colores | Colores un poco distintos; fotos de antes y después para comparar | Artista 3D, Probador |
| 4 | Física con cannon-es para los objetos sueltos y los golpes | Los objetos chocan entre sí y se apilan | Ingeniero de física |
| 5 | **Primera mejora visible del documento:** modelos reales para el hidrógeno, el cobalto y el níquel, con `agregar-modelo.ps1` y `modelos/licencias.md` | Tres pedestales con modelo real | Artista 3D, Especialista en rendimiento |
| 6 | Animaciones de los modelos (animales que respiran y caminan en su sitio) | Los modelos se mueven | Animador |
| 7 en adelante | Más modelos por piso, de a uno | Un piso más realista por ronda | Artista 3D, Guardián |

## Informe del Guardián de la metodología (estado de hoy)

| Piso | Semántica | Episódica | Emocional | Instrumental |
|---|---|---|---|---|
| 1 (1 al 28) | 28 de 28 (descripción y escena) | 0 de 28 | 0 de 28 | 0 de 28 |
| 2 (29 al 42) | 14 de 14 | 13 de 14 (falta el 29) | 13 de 14 (falta el 29) | 13 de 14 (falta el 29) |
| 2 (43 al 56) | solo nombre | — | — | — |

Las capas que faltan solo las puedes escribir tú. En el primer nivel, tus descripciones ya dicen la emoción y
la acción («con miedo», «cuelgo de una mano»). Si quieres, el Guardián las puede proponer a partir de ahí
para que tú las confirmes. La episódica no se propone nunca.

## Lo que necesito que decidas

1. **Orden:** empezar por las rondas 0 y 1, que no cambian nada visible (recomendado).
2. **Física:** solo para los objetos (recomendado) o también para el jugador.
3. **Estilo de modelos:** «low poly» CC0 uniforme (recomendado) o más realista con CC-BY, citando a cada autor.
4. **Agentes:** empezar con 4 (Arquitecto, Probador, Guardián y Gestor de datos, como sugiere el documento) o
   crear los 12 desde ya.

## Riesgos

- La ciudad sigue necesitando internet para cargar Three.js y la física, como hoy.
- Cada modelo suma peso a la carpeta y al tiempo de carga; el Especialista en rendimiento pone un tope por
  modelo (por ejemplo, 1 MB).
- El repositorio es público: lo que esté en esta carpeta, incluidas tus imágenes y capas, queda visible si
  se sube.
