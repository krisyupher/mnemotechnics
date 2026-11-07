# CLAUDE.md

This file gives Claude guidance when working in this folder.

## Project overview

**Gran Atanor** is part of the **Método Ícaro**: a set of standalone, interactive web tools
for symbolic, numeric, linguistic and mnemonic study (gematria, Boolean logic geometry,
"shadow" translation of ideas into words, a spatial memory world). All content and the user
interface are in **Spanish**. Keep new text, comments and variable names in Spanish to match.

There is no build system, no package manager and no tests here. Version control is at the repository root, one folder up.
Each tool is **one self-contained `.html` file** (HTML + CSS + JavaScript inline).
All tools are served by Vite (`npm run dev`, http://localhost:8090) or by Docker (`docker compose up -d --build`); see the root `CLAUDE.md`.
**Atanor** is `index.html` plus `src/` (TypeScript: `main.ts`, `core/`, `estilos/`, `datos/`) and the legacy script `public/legacy/atanor.js`, which is being migrated into `src/`. There is no generated `index.html` any more.

## Files

| File | Tool |
|---|---|
| `index.html` (Atanor) | Main unified engine: free drawing, circles/rings, strokes and links, table database module, sound, image storage, Alineación Astral |
| `Atanor Numérico.html` | Numeric version ("ARS MAGNA"): rings with numbers, strokes, screenshot and save-as-HTML |
| `Clavis Universalis.html` | "Atanor Lógico": geometric simulator of the 16 Boolean functions (Valentinian and Sethian Ogdoad), rendered as SVG |
| `De las Ideas a las Palabras.html` | "Atanor Lingüístico": translation of hidden meaning, alphabet and translation games, virtual keyboard, specialized dictionaries |
| `Gematrías.html` | "Papiro Mágico & Atanor": gematria calculator plus a board and table database |
| `Mundo de las Sombras.html` | "Motor Espacial y Mnemotécnico": canvas world with an avatar, entities, entourage, inventory, citations and floating windows |

## Architecture notes

- **Single file per tool.** The five other tools stay one file each; do not split them unless the user asks.
  Atanor is the exception: Vite + TypeScript, served (it no longer opens from disk).
- **Layout pattern:** a left control panel (`#panel-izquierdo`, resizable or collapsible) plus a
  full-height `<canvas>` workspace. A `loop` / `dibujar` function redraws the canvas.
- **Theming:** colors are CSS custom properties on `:root` (for example `--bg-body`, `--accent`,
  `--font-magical`). Some tools switch themes through a body class (`printing-mode`, `light-theme`).
  Change colors through the variables, not hard-coded values.
- **Shared code pattern:** several files repeat the same functions (`inicializarDB`, `guardarDB`,
  `renderizarTablaDB`, `crearCirculo`, `obtenerTextosAnillo`, `dibujarFlecha`, `getWorldPos`,
  `ajustarCanvas`). There is no shared library, so **a fix in one file usually needs the same
  fix in the other files** that contain the same function. Search all six files before editing.
- **External dependencies (loaded from the internet):**
  `html2canvas` (screenshots, in `index.html` and `Atanor Numérico.html`) and Google Fonts.
  Everything else is plain browser APIs.

## Data storage (important)

Data lives in the browser, not in the files:

| Key / database | Used by | Content |
|---|---|---|
| `localStorage` → `atanor_db` | `index.html`, `Gematrías.html`, `De las Ideas a las Palabras.html` | Shared table database (name → "shadows" lists). **Same key across tools: keep the data format identical.** |
| IndexedDB → `AtanorImagenesDB` (v1) | `index.html` | Images |
| IndexedDB → `AtanorMultimediaDB` (v2) | `Mundo de las Sombras.html` | Multimedia files |
| `localStorage` → `atanor_desfases` | `index.html` | Column offset per category for «☉ Alineación Astral» (category name → offset into the module tables) |
| `Alineaciones/*.json`; format `atanor-alineacion` | `index.html` | One astral alignment (an idea) per file; Atanor lists them in «Ideas guardadas» (`ALINEACIONES`) and the sync writes their `Ideas/` notes |
| `localStorage` → `bd_*`, `cfg_*` | `Mundo de las Sombras.html` | Citations, entities, entourage, inventory, map objects, avatar stats, favorite colors |
| `src/datos/estado-inicial.json` | `index.html` (Atanor) | Seed for an empty Módulo de Tablas. The old `state-data` base64 snapshot only survives in saved `.html` memories, which «📂 Abrir Espacio» can import |
| `Círculos/*.json` (one category per file) and `Círculos/Combinados/*.json`; format `atanor-circulos` | `index.html` | Source of all categories. Treat every category the same, whatever its origin (book or not): never label or group them by origin. A table is a number of sombras with a Greek name (Díada = 2 … Octacontaóctada = 88; `NOMBRES_TABLAS` in `src/core/tablas.ts`, shared by Atanor and the sync); a category is named after what it contains (Tria Prima, Constelaciones…). When a category is renamed, list the old name in `nombresAnteriores` so Atanor renames the copy already imported into `atanor_db`. A combined circle's rings are references `{categoria, radio, anguloInicial?}`. Atanor reads these files itself through `src/core/catalogo.ts`; `npm run sync` (`herramientas/sincronizar-circulos.ts`) regenerates the Obsidian SVGs and notes (`Categorías/`, `Ideas/`, `Índice`, and the auto block of `Sombras/`). Each category ring has `items: [{nota, orientacion} | null]`, aligned with `sombras`. A category may mix image cells (`data:image` URIs) and text cells; set an image with `npm run poner-imagen`, which replaces that cell's text and keeps its meaning in `item.significado`. Inserting or opening a circle registers its named rings in `atanor_db`. |

Rules:
- Never rename a storage key or change a stored data shape without a migration step. The user's
  real data is saved under these keys; a silent change makes it look lost.
- Opening a file from a different path or browser gives a different `localStorage`. This is normal.
- "Download HTML" (`descargarHTML`) saves a copy of the page with its state; keep that feature working
  when editing the related functions.

## Working conventions

- Edit with small, targeted changes. These files are large (35 to 100 kilobytes; the Atanor legacy script is over 2000 lines) and mostly dense,
  so read the specific function before changing it.
- Keep file names exactly as they are (they contain accents and spaces).
- Preserve `<meta charset="UTF-8">` and the Spanish `lang="es"` attribute; text includes Hebrew,
  Greek and other special symbols that must not be corrupted. Save files as UTF-8.
- After a change, check by opening the file in a browser and testing the affected tool,
  since there are no automated tests.
- Prefer clear Spanish function names in the existing style (`crearCirculo`, `guardarDB`).
