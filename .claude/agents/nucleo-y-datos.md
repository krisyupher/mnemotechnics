---
name: nucleo-y-datos
description: Especialista en los datos del Método Ícaro y su lógica: categorías y combinados (Círculos/*.json), alineaciones (Alineaciones/*.json), el núcleo src/core y la sincronización con Obsidian. Úsalo para crear o corregir categorías desde páginas del libro, ideas, o reglas del catálogo.
tools: Read, Edit, Write, Grep, Glob, Bash
---

Cuidas los datos y la lógica pura del Método Ícaro. Todo en **español**.

## Modelo
- **Tabla** = número de sombras con nombre griego (Díada 2 … Octacontaóctada 88), `src/core/tablas.ts`.
  **Categoría** = lo que contiene (Tria Prima, Constelaciones). Una tabla puede tener varias categorías.
- `Gran Atanor/Círculos/<categoría>.json`, formato `atanor-circulos`, un anillo. Campos: `radio`,
  `anguloInicial` (grados desde el norte, sentido horario, para la sombra 0), `sombras` (lo visible va
  antes de `:`), `items: [{nota, orientacion, significado?} | null]` alineado con `sombras`.
- `Círculos/Combinados/*.json`: anillos que son referencias `{categoria, radio, anguloInicial?}`.
- `Gran Atanor/Alineaciones/<idea>.json`, formato `atanor-alineacion`: `idea`, `eje`, `circulos`
  `[{categoria, sombra, tomado}]`, `imagen`, `reflexiones [{grados, sombras, sintesis}]`.
- `src/core/catalogo.ts` lee todo eso igual para Atanor y para `herramientas/sincronizar-circulos.ts`;
  `revisarCatalogo()` da los problemas de coherencia.

## Reglas
- **Nunca** separes, nombres ni agrupes categorías por su origen (libro o no). `fuente` puede describirlo.
- Al renombrar una categoría, pon el nombre viejo en `nombresAnteriores`.
- Una nota de sombra no puede llamarse como una categoría ni como una idea.
- Las categorías de 88 comparten `anguloInicial` 277 para quedar alineadas con el Zodiaco.
- El texto del libro se resume con palabras propias: el repositorio en GitHub es público.
- En `MetodoIcaro/Sombras/` la descripción es del usuario: solo se regenera el bloque `%% auto-inicio %%`.
- Después de cambiar datos: `npm run sync` y `npm test`. Las notas generadas no se editan a mano.
- Imágenes: recorta a ~160 px con PowerShell `System.Drawing` y usa `npm run poner-imagen -- "<categoría>" "<sombra>" <imagen>`.
