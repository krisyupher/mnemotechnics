// Geometría de los círculos: rumbos de las sombras y alineaciones entre anillos.
// Rumbo: grados en sentido horario desde el norte (arriba). 0 = norte, 90 = este, 180 = sur.

export const RUMBOS = ['Norte', 'Noreste', 'Este', 'Sureste', 'Sur', 'Suroeste', 'Oeste', 'Noroeste'] as const;

/** Lo mínimo de un anillo de Atanor para la geometría: su giro (radianes) y cuántas sombras tiene. */
export interface AnilloGirable {
    rotacion: number;
    size: number;
}

/** Diferencia entre dos rumbos, de 0 a 180. */
export function distanciaAngular(a: number, b: number): number {
    return Math.abs(((a - b) % 360 + 540) % 360 - 180);
}

/** «Noroeste (300°)»: el rumbo de los ocho más cercano y los grados. */
export function nombreRumbo(g: number): string {
    const n = ((g % 360) + 360) % 360;
    return `${RUMBOS[Math.round(n / 45) % 8]} (${Math.round(n) % 360}°)`;
}

/** Rumbo de la sombra k de un anillo. */
export function rumboDeSombra(anillo: AnilloGirable, k: number): number {
    const g = (anillo.rotacion * 180 / Math.PI + k * 360 / anillo.size) % 360;
    return g < 0 ? g + 360 : g;
}

/** La sombra más cercana al eje y si está alineada con él (a menos de 1°). */
export function sombraEnEje(anillo: AnilloGirable, eje: number): { indice: number; alineada: boolean } {
    let indice = 0, dmin = Infinity;
    for (let k = 0; k < anillo.size; k++) {
        const d = distanciaAngular(rumboDeSombra(anillo, k), eje);
        if (d < dmin) { dmin = d; indice = k; }
    }
    return { indice, alineada: dmin < 1 };
}

/** Giro (radianes) que deja la sombra k en el rumbo indicado. */
export function rotacionParaEje(size: number, k: number, eje: number): number {
    return (eje - k * 360 / size) * Math.PI / 180;
}

export interface GrupoAlineado {
    grados: number;
    /** Sombras alineadas en ese rumbo: anillo y posición, del centro hacia afuera. */
    puntos: { aIdx: number; k: number }[];
}

/**
 * Reflexión astral: sombras de anillos distintos que caen en el mismo rumbo (± tolerancia en grados),
 * fuera del eje. Ordenadas por rumbo.
 */
export function calcularReflexion(anillos: AnilloGirable[], eje: number, tolerancia = 1): GrupoAlineado[] {
    const puntos: { aIdx: number; k: number; g: number }[] = [];
    anillos.forEach((a, aIdx) => { for (let k = 0; k < a.size; k++) puntos.push({ aIdx, k, g: rumboDeSombra(a, k) }); });
    const grupos: { g: number; puntos: { aIdx: number; k: number }[] }[] = [];
    puntos.sort((x, y) => x.g - y.g).forEach(p => {
        const grupo = grupos.find(gr => distanciaAngular(gr.g, p.g) <= tolerancia && !gr.puntos.some(q => q.aIdx === p.aIdx));
        if (grupo) grupo.puntos.push({ aIdx: p.aIdx, k: p.k });
        else grupos.push({ g: p.g, puntos: [{ aIdx: p.aIdx, k: p.k }] });
    });
    return grupos
        .filter(gr => gr.puntos.length >= 2 && distanciaAngular(gr.g, eje) > tolerancia)
        .map(gr => ({ grados: Math.round(gr.g) % 360, puntos: gr.puntos.sort((x, y) => x.aIdx - y.aIdx) }))
        .sort((x, y) => x.grados - y.grados);
}
