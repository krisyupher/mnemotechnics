// Columnas: lo que guarda una sombra es su posición en las demás categorías de su tabla y en las
// tablas del Módulo de Tablas (El Método Ícaro, págs. 57–58: «las cosas que he memorizado en ellas»).
import type { BaseTablas, Plantilla } from './tipos';

export const esCeldaImagen = (s: unknown): boolean =>
    typeof s === 'string' && (s.startsWith('data:image') || s.startsWith('idb://'));

/** Palabras de una sombra sin tildes ni mayúsculas, para reconocerla en otra tabla. */
export function clavesTexto(s: unknown): string[] {
    if (typeof s !== 'string' || esCeldaImagen(s)) return [];
    return s.normalize('NFD').replace(/[̀-ͯ︎️]/g, '').toLowerCase()
        .split(/[:·(),]/).map(x => x.trim()).filter(x => x && x !== '?');
}

export interface Desfase {
    desfase: number;
    /** Si hay una tabla del Módulo que coincide lo suficiente para fiarse del desfase. */
    seguro: boolean;
}

/**
 * Las tablas del Módulo pueden empezar en otra sombra que la categoría: la columna de la sombra i es
 * (i + desfase) % n. Se deduce de la tabla del módulo que más sombras comparte con la categoría.
 */
export function deducirDesfase(sombras: string[], tablas: BaseTablas): Desfase {
    const n = sombras.length;
    let mejor = { desfase: 0, aciertos: 0 };
    for (const t of tablas[n] ?? []) {
        for (let o = 0; o < n; o++) {
            let aciertos = 0;
            for (let i = 0; i < n; i++) {
                const A = clavesTexto(sombras[i]), B = clavesTexto(t.sombras[(i + o) % n]);
                if (A.some(x => B.includes(x))) aciertos++;
            }
            if (aciertos > mejor.aciertos) mejor = { desfase: o, aciertos };
        }
    }
    return { desfase: mejor.desfase, seguro: mejor.aciertos > 0 && mejor.aciertos >= Math.min(2, n - 1) };
}

export interface FilaColumna {
    tabla: string;
    texto: string;
}

/**
 * Lo que guarda la sombra i de la categoría cat. mismaTabla: las categorías con su mismo número de sombras
 * (incluida cat). Las tablas del Módulo solo entran si el desfase es seguro.
 */
export function contenidoDeSombra(cat: Plantilla, i: number, mismaTabla: Plantilla[], tablas: BaseTablas, desfase: Desfase) {
    const n = cat.anillos[0].sombras.length;
    const filas: FilaColumna[] = [];
    // Una celda con imagen se toma por su nombre (y su significado), no por la imagen
    for (const p of mismaTabla) {
        if (p === cat || p.nombre === cat.nombre) continue;
        let s = p.anillos[0].sombras[i];
        const item = p.anillos[0].items?.[i];
        if (esCeldaImagen(s)) s = item ? item.nota + (item.significado ? ': ' + item.significado : '') : '?';
        filas.push({ tabla: p.nombre, texto: s });
    }
    if (desfase.seguro) {
        for (const t of tablas[n] ?? []) {
            if (mismaTabla.some(p => p.nombre === t.nombre)) continue;
            filas.push({ tabla: t.nombre, texto: t.sombras[(i + desfase.desfase) % n] });
        }
    }
    return {
        filas: filas.filter(f => typeof f.texto === 'string' && f.texto.trim() && f.texto !== '?' && !esCeldaImagen(f.texto)),
        seguro: desfase.seguro
    };
}
