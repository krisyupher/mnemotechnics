# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Tools and notes for the **Método Ícaro**, a way of memorizing books with concentric, rotating
"memory circles". All content and UI are in **Spanish**; keep new text, comments and names in Spanish.

| Path | Content |
|---|---|
| `Gran Atanor/` | Vite root. `index.html` is **Atanor**; the other `*.html` are standalone tools (see `Gran Atanor/CLAUDE.md`). |
| `Gran Atanor/src/core/` | Pure, typed, tested logic: catalog, tables, geometry, columns. No DOM. |
| `Gran Atanor/src/main.ts` | Entry: loads styles and data, exposes `window.Nucleo`, `CIRCULOS_LIBRO`, `ALINEACIONES`, `ESTADO_INICIAL` |
| `Gran Atanor/public/legacy/atanor.js` | Legacy Atanor UI (classic script, runs after `main.ts`), being migrated into `src/` |
| `Gran Atanor/Círculos/`, `Alineaciones/` | **Source of truth:** one `.json` per category (plus `Combinados/`) and per idea |
| `Gran Atanor/legado/` | The last offline build, only to export old browser data (see below) |
| `MetodoIcaro/` | Obsidian vault (generated notes plus hand-written descriptions) |
| `Ciudad de la Memoria/` | Standalone 3D memory palace (`ciudad.html`, Three.js 170 from jsdelivr via import map, own code as classic scripts) opened from disk: each building is a circular amphitheatre, one ring per floor, 28 positions with 28 at the entrance, a stair tower at each reference (7, 14, 21, 28); content in `datos/` (one file per floor, listed in `datos/indice.js`), images in `imagenes/`. Own rules in its `CLAUDE.md`; user guide in `LEEME.md`; check data with `node "Ciudad de la Memoria/herramientas/revisar-datos.mjs"`; test `tests/e2e/ciudad.spec.ts` |
| `herramientas/` | Node scripts: Obsidian sync and images |
| `tests/unit/`, `tests/e2e/` | Vitest (core, against the real data) and Playwright (Atanor in Chromium) |
| `.claude/agents/`, `.claude/skills/orquestar/` | Specialist agents and the `/orquestar` playbook |

## Commands

```bash
npm run dev          # Vite with reload → http://localhost:8090
npm run typecheck    # tsc
npm test             # Vitest; one file: npx vitest run tests/unit/geometria.test.ts
npm run e2e          # Playwright (builds and serves on :4173); one test: npx playwright test -g "Fe"
npm run check        # all of the above plus the build
npm run sync         # regenerate the Obsidian notes after changing Círculos/ or Alineaciones/
npm run poner-imagen -- "<categoría>" "<sombra>" <imagen>   # then npm run sync
docker compose up -d --build    # tested build served by nginx → http://localhost:8090
```

Port 8080 belongs to another project of the user; Atanor uses **8090**. Crop images to about 160 px first;
PIL is not available here, so use PowerShell `System.Drawing`. The tools need a server now: opening
`index.html` from disk does not work.

## How the data flows

- Atanor reads `Círculos/*.json`, `Combinados/*.json` and `Alineaciones/*.json` itself
  (`import.meta.glob` in `src/main.ts`) through `src/core/catalogo.ts`; nothing is embedded or copied.
  A circle or an idea opens by URL: `/?circulo=Tria%20Prima`, `/?idea=Fe`.
- `herramientas/sincronizar-circulos.ts` uses the same catalog and only writes Obsidian:
  `MetodoIcaro/Círculos/*.svg`, `Categorías/*.md`, `Ideas/*.md`, `Índice.md`, and the block between
  `%% auto-inicio %%` and `%% auto-fin %%` in each `Sombras/*.md`. It stops if `revisarCatalogo()`
  finds problems. Never hand-edit generated notes; CI fails if they are out of date.
- Text outside the auto block in `Sombras/` is the user's description and is never overwritten.
- The Módulo de Tablas lives in `localStorage` → `atanor_db`; an empty one is seeded from
  `src/datos/estado-inicial.json`. `registrarTablasDeCirculo()` copies named rings into it and never
  overwrites the user's tables, so a module table and a category can share a name and differ.
- «💾 Guardar Espacio (JSON)» / «📂 Abrir Espacio» save and load the whole workspace. «Abrir Espacio» also
  reads the `.html` memories of the old offline version, which is how data from `file://` moves to the
  server: open `Gran Atanor/legado/Atanor sin servidor.html` in the old browser, «Guardar Espacio (HTML)»,
  then open that file in the new Atanor.

## Architecture and agents

- Strangler migration: move one cohesive block at a time from `public/legacy/atanor.js` to
  `src/core` (pure, with a test) and `src/ui` (DOM). Anything the HTML calls via `onclick` must stay on
  `window`. Top-level `let`s of the legacy script are not `window` properties.
- For tasks that span layers, use `/orquestar`: the main session plans and delegates to
  `nucleo-y-datos`, `frontend-atanor`, `devops` and `tester`, with `arquitecto` reviewing.
- CI (`.github/workflows/ci.yml`): types, unit tests, Obsidian in sync, Playwright, Docker image.

## Data model

- A **table** is a number of sombras with a Greek name (Díada = 2 … Octacontaóctada = 88). The list
  is `NOMBRES_TABLAS` in `src/core/tablas.ts`, shared by Atanor and the sync.
- A **category** is named after what it contains (Tria Prima, Constelaciones). A table can hold
  several categories. When renaming one, add the old name to `nombresAnteriores`.
- **Never classify categories by origin** (book or not) in names, folders, JSON or notes. Group them
  only by table. `fuente` may describe an origin, but not as a classification.
- Ring fields: `anguloInicial` is degrees clockwise from north for element 0, and `items` is
  `[{nota, orientacion, significado?} | null]`, aligned with `sombras`.
- Only the text before `:` in a sombra is drawn; the rest is its meaning.
- A cell is text or a `data:image` URI, and one category can mix both. Image cells keep their meaning
  in `item.significado`.
- A combined circle's rings are references `{categoria, radio, anguloInicial?}`, so nothing is
  duplicated. Combined circles exist only in Atanor, never in Obsidian.
- The 88-position categories share `anguloInicial` 277, ordered by right ascension, so the zodiac
  constellations fall inside their sector of the Zodiaco category. Keep positions aligned between them.

## Astral alignment (Alineación Astral)

Book pp. 56–59: an idea goes in the center; from each chosen circle one sombra is aligned on an axis
(south by default); "entering" a sombra shows its column, the same position in the other categories of
its table plus the module's tables; what is taken composes the idea's image; sombras that line up on
other bearings give the "astral reflection". The «☉ Alineación Astral» window in Atanor does all of this.

- Saved as `Gran Atanor/Alineaciones/<idea>.json`, format `atanor-alineacion`:
  `{ idea, eje, circulos: [{categoria, sombra, tomado}], imagen, reflexiones: [{grados, sombras: [{categoria, sombra}], sintesis}] }`.
  `eje` and `grados` are bearings clockwise from north. `sombra` is the item's `nota`.
- Module tables may start at another sombra than the category; Atanor guesses the column offset from the
  best-matching module table, and the user can shift it («⟳ Correr columnas»), stored in `localStorage` → `atanor_desfases`.
- Book text about an idea is paraphrased, never copied: the repository is public.

## Obsidian conventions

The vault is meant to be read as a graph: one note per item, linked to its categories.

- There are no notes for orientations or combined circles. `Ideas/` holds one generated note per alignment.
- Items shared between categories reuse one note (Agua, Tierra, Fuego, Mercurio).
- Zodiac constellations are named `X (constelación)` so they do not clash with the sign notes.
- A note name must not match a category name: both resolve as the same `[[link]]`.
- `Libro - El Método Ícaro.md` holds only notes about the book's pages.

## Git

- `origin` is the **public** GitHub repository `krisyupher/mnemotechnics`, branch `master`.
- Obsidian rewrites `MetodoIcaro/.obsidian/graph.json` while it is open. Leave it out of commits
  unless asked.
- The LF to CRLF warnings on commit are harmless.
