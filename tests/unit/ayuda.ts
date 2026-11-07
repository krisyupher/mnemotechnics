// Carga los datos reales del repositorio para las pruebas.
import fs from 'node:fs';
import path from 'node:path';
import { construirCatalogo, type Alineacion, type BaseTablas, type DocumentoCirculos } from '../../Gran Atanor/src/core';

export const RAIZ = path.resolve(__dirname, '..', '..');
const GRAN_ATANOR = path.join(RAIZ, 'Gran Atanor');

function leer<T>(carpeta: string): [string, T][] {
    return fs.readdirSync(carpeta).filter(f => f.endsWith('.json'))
        .map(f => [f, JSON.parse(fs.readFileSync(path.join(carpeta, f), 'utf8')) as T]);
}

export function catalogoReal() {
    return construirCatalogo(
        leer<DocumentoCirculos>(path.join(GRAN_ATANOR, 'Círculos')),
        leer<DocumentoCirculos>(path.join(GRAN_ATANOR, 'Círculos', 'Combinados')),
        leer<Alineacion>(path.join(GRAN_ATANOR, 'Alineaciones'))
    );
}

/** Las tablas con que empieza el Módulo de Tablas. */
export function tablasIniciales(): BaseTablas {
    return JSON.parse(fs.readFileSync(path.join(GRAN_ATANOR, 'src', 'datos', 'estado-inicial.json'), 'utf8')).db;
}
