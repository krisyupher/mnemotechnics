// Tipos de los datos del Método Ícaro: los archivos de Círculos/ y Alineaciones/ y lo que Atanor dibuja.

/** Una sombra de una categoría: su nota en Obsidian y su rumbo de origen. */
export interface Item {
    nota: string;
    orientacion: string;
    /** Significado de una celda con imagen (en una de texto va después de ':'). */
    significado?: string;
}

/** Anillo tal como está en el .json: sombras propias o referencia a una categoría (combinados). */
export interface AnilloArchivo {
    nombre?: string;
    nombresAnteriores?: string[];
    radio: number;
    /** Grados en sentido horario desde el norte donde va la primera sombra. */
    anguloInicial?: number;
    sombras?: string[];
    items?: (Item | null)[];
    /** En un combinado: nombre de la categoría que pone sus sombras en este anillo. */
    categoria?: string;
}

export interface CirculoArchivo {
    nombre: string;
    nombresAnteriores?: string[];
    fuente?: string;
    estilo?: string;
    textoRecto?: boolean;
    textoRadial?: boolean;
    tamanoFuente?: number;
    radioCentral?: number;
    anillos: AnilloArchivo[];
}

/** Un archivo .json de Círculos/ o Círculos/Combinados/ (formato "atanor-circulos"). */
export interface DocumentoCirculos {
    formato: 'atanor-circulos';
    version?: number;
    descripcion?: string;
    circulos: CirculoArchivo[];
}

/** Anillo ya resuelto: siempre trae sus sombras. */
export interface Anillo extends AnilloArchivo {
    sombras: string[];
    anguloInicial: number;
}

/** Círculo listo para Atanor: categoría (un anillo) o combinado (varios). */
export interface Plantilla extends CirculoArchivo {
    anillos: Anillo[];
    /** Grupo del selector: la tabla, p. ej. «Tríada (3)», o «Combinados». */
    grupo: string;
}

export interface SombraAlineada {
    categoria: string;
    sombra: string;
}

/** Un archivo .json de Alineaciones/ (formato "atanor-alineacion"): una idea. */
export interface Alineacion {
    formato: 'atanor-alineacion';
    version?: number;
    idea: string;
    /** Rumbo del eje en grados desde el norte (180 = sur). */
    eje: number;
    circulos: { categoria: string; sombra: string | null; tomado?: string[] }[];
    imagen?: string;
    reflexiones?: { grados: number; sombras: SombraAlineada[]; sintesis?: string }[];
}

/** Una tabla del Módulo de Tablas (localStorage → atanor_db). */
export interface TablaModulo {
    nombre: string;
    sombras: string[];
    tipo?: 'imagenes';
}

/** atanor_db: número de sombras → tablas. */
export type BaseTablas = Record<string, TablaModulo[]>;
