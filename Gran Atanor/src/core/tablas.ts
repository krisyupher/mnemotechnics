// La tabla es el número de sombras (Díada, Tríada...); la categoría, lo que contiene (Tria Prima, Musas...).

export const NOMBRES_TABLAS: Readonly<Record<number, string>> = {
    1: 'Mónada', 2: 'Díada', 3: 'Tríada', 4: 'Tétrada', 5: 'Péntada', 6: 'Héxada', 7: 'Hebdómada', 8: 'Ogdóada',
    9: 'Enéada', 10: 'Década', 12: 'Dodécada', 22: 'Icosíada', 28: 'Icosióctada', 88: 'Octacontaóctada'
};

/** «Tríada», o «Tabla de 30» si el tamaño no tiene nombre. */
export function nombreTabla(n: number): string {
    return NOMBRES_TABLAS[n] ?? `Tabla de ${n}`;
}

/** «Tríada (3)», para menús y pestañas. */
export function etiquetaTabla(n: number): string {
    return NOMBRES_TABLAS[n] ? `${NOMBRES_TABLAS[n]} (${n})` : `Tabla de ${n}`;
}
