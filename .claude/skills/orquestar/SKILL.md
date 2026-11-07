---
name: orquestar
description: Orquesta una tarea grande del proyecto Método Ícaro repartiéndola entre los agentes especialistas (frontend-atanor, nucleo-y-datos, tester, arquitecto, devops) y verificando el resultado. Úsalo cuando el usuario pida /orquestar o una tarea que toque varias capas.
---

# Orquestar una tarea

Tú (la sesión principal) eres el orquestador: planificas, repartes, integras y verificas. Los agentes
especialistas no pueden lanzar otros agentes; por eso el reparto lo haces tú.

## 1. Entender y planificar
- Lee la petición y el estado (`git status`, archivos afectados). Si una decisión es del usuario
  (nombres, qué mostrar, borrar algo), pregúntala antes de repartir.
- Divide la tarea en piezas con **archivos separados**. Asigna cada pieza:
  - Datos, categorías, ideas, núcleo `src/core`, sincronización con Obsidian → `nucleo-y-datos`
  - Interfaz de Atanor, lienzo, paneles, migración del legado a `src/ui` → `frontend-atanor`
  - Docker, Vite, CI → `devops`
  - Pruebas nuevas o que faltan → `tester`
- Si el cambio es grande o toca límites entre capas, pide antes una revisión a `arquitecto`.

## 2. Repartir
- Lanza en paralelo las piezas independientes (ninguna necesita el resultado de otra ni toca sus
  archivos); las dependientes, en orden. Cada encargo dice: objetivo, archivos, reglas que aplican y
  qué significa «terminado».
- Lo pequeño (una edición, un par de comandos) hazlo tú mismo: un agente cuesta más que eso.

## 3. Integrar y verificar
- Revisa lo que hizo cada agente (el diff, no solo su informe).
- Pide a `tester` que corra `npm run typecheck`, `npm test` y `npm run e2e`, y que cubra lo nuevo.
- Si cambiaron datos: `npm run sync`. Si cambió la entrega: `docker compose up -d --build` y prueba http://localhost:8090.
- Opcional: `arquitecto` revisa el resultado final.

## 4. Informar
Resume al usuario, en español: qué cambió, qué se verificó y con qué resultado, y lo que queda pendiente.
No hagas commit ni push sin que el usuario lo pida.
