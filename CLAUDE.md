# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Tools and notes for the **Método Ícaro**, a way of memorizing books with concentric, rotating
"memory circles". All content and UI are in **Spanish**; keep new text, comments and names in Spanish.

| Path | Content |
|---|---|
| `Gran Atanor/` | Standalone HTML tools. `Gran Atanor/CLAUDE.md` covers their architecture and browser storage. |
| `Gran Atanor/Círculos/` | **Source of truth:** one `.json` per category, plus `Combinados/` |
| `MetodoIcaro/` | Obsidian vault (generated notes plus hand-written descriptions) |
| `herramientas/` | Node scripts that connect the two |
| `Tablas Atanor.md` | Old reference snapshot of the module's tables; nothing reads it |

## Commands

There is no build step, package manager, linter or test suite. Run from the repository root:

```bash
node herramientas/sincronizar-circulos.js
```

Run it after changing any `Círculos/**/*.json` **or** `Gran Atanor/Atanor.html`.

```bash
node herramientas/poner-imagen.js "<categoría>" "<sombra>" <imagen>
```

Puts an image into a category cell, then run the sync. Crop to about 160 px first; PIL is not
available here, so use PowerShell `System.Drawing`.

To check a change, serve the repository and test in a browser, since there are no automated tests:

```bash
python -m http.server 8765
```

The Browser pane shows `file://` pages as static snapshots without running their scripts.

## How the data flows

`sincronizar-circulos.js` reads `Círculos/*.json` and `Combinados/*.json` and generates everything else:

- the `CIRCULOS_LIBRO` block inside `Atanor.html`, between the `/*INICIO-CIRCULOS-LIBRO*/` markers;
- one `.html` copy of Atanor per circle, next to its `.json`, opening with that circle centered;
- `MetodoIcaro/Círculos/*.svg`, `MetodoIcaro/Categorías/*.md` and `MetodoIcaro/Índice.md`;
- the block between `%% auto-inicio %%` and `%% auto-fin %%` in each `MetodoIcaro/Sombras/*.md`.

Never hand-edit any of those. The `.html` copies embed all of `Atanor.html`, so a code change
appears in every copy only after a sync, and a large diff across them is normal.

Text outside the auto block in `Sombras/` is the user's description and is never overwritten. A new
note gets «Descripción pendiente»; write its description by hand.

Inside Atanor, `registrarTablasDeCirculo()` copies each named ring into the Módulo de Tablas
(`atanor_db` in `localStorage`). It never overwrites the user's tables, so a module table and a
category can share a name and differ in content or order.

## Data model

- A **table** is a number of sombras with a Greek name (Díada = 2 … Octacontaóctada = 88). The list
  is `NOMBRES_TABLAS`, duplicated in `Atanor.html` and `sincronizar-circulos.js`: keep both in sync.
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

## Obsidian conventions

The vault is meant to be read as a graph: one note per item, linked to its categories.

- There are no notes for orientations or combined circles.
- Items shared between categories reuse one note (Agua, Tierra, Fuego, Mercurio).
- Zodiac constellations are named `X (constelación)` so they do not clash with the sign notes.
- A note name must not match a category name: both resolve as the same `[[link]]`.
- `Libro - El Método Ícaro.md` holds only notes about the book's pages.

## Git

- `origin` is the **public** GitHub repository `krisyupher/mnemotechnics`, branch `master`.
- Obsidian rewrites `MetodoIcaro/.obsidian/graph.json` while it is open. Leave it out of commits
  unless asked.
- The LF to CRLF warnings on commit are harmless.
