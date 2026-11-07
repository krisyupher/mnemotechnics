import { describe, expect, it } from 'vitest';
import { clavesTexto, contenidoDeSombra, deducirDesfase, nombreSombra, type Plantilla } from '../../Gran Atanor/src/core';
import { catalogoReal, tablasIniciales } from './ayuda';

const catalogo = catalogoReal();
const tablas = tablasIniciales();
const categoria = (nombre: string) => catalogo.categorias.find(c => c.nombre === nombre)!;
const mismaTabla = (cat: Plantilla) => catalogo.categorias.filter(p => p.anillos[0].sombras.length === cat.anillos[0].sombras.length);
const indice = (cat: Plantilla, nota: string) => cat.anillos[0].sombras.findIndex((_, i) => nombreSombra(cat, i) === nota);

function columna(nombre: string, nota: string) {
    const cat = categoria(nombre);
    return contenidoDeSombra(cat, indice(cat, nota), mismaTabla(cat), tablas, deducirDesfase(cat.anillos[0].sombras, tablas));
}

describe('clavesTexto', () => {
    it('reconoce una sombra sin tildes, mayúsculas ni símbolos', () => {
        expect(clavesTexto('🜔: Sal · Alma pasional (Noroeste)')).toEqual(['🜔', 'sal', 'alma pasional', 'noroeste']);
        expect(clavesTexto('data:image/png;base64,xyz')).toEqual([]);
        expect(clavesTexto('?')).toEqual([]);
    });
});

describe('deducirDesfase', () => {
    it('encuentra dónde empieza cada tabla del módulo respecto de su categoría', () => {
        expect(deducirDesfase(categoria('Tria Prima').anillos[0].sombras, tablas)).toEqual({ desfase: 2, seguro: true });
        expect(deducirDesfase(categoria('Emociones').anillos[0].sombras, tablas)).toEqual({ desfase: 3, seguro: true });
    });

    it('no se fía cuando ninguna tabla del módulo coincide', () => {
        expect(deducirDesfase(categoria('Valor de Verdad').anillos[0].sombras, tablas).seguro).toBe(false);
    });
});

// El Método Ícaro, págs. 57–58: lo que el autor guarda en cada sombra elegida para la Fe
describe('lo que guarda una sombra (su columna)', () => {
    const textos = (nombre: string, nota: string) => columna(nombre, nota).filas.map(f => f.texto);

    it('Alma pasional (Sal) guarda el superyó y la 2.ª Ley de Newton', () => {
        expect(textos('Tria Prima', 'Alma pasional')).toEqual(expect.arrayContaining(['Superyó: Superego', 'Dinámica']));
    });

    it('Alma racional (Mercurio) guarda el yo y la 3.ª Ley de Newton', () => {
        expect(textos('Tria Prima', 'Alma racional')).toEqual(expect.arrayContaining(['Yo: Ego', 'Reacción']));
    });

    it('Venus guarda la lujuria, la sustancia (el mol) y la retórica', () => {
        expect(textos('Astros', 'Venus')).toEqual(expect.arrayContaining(['Lujuria', 'Sustancia', 'Retórica']));
    });

    it('sin desfase seguro no mezcla columnas del módulo', () => {
        const { filas, seguro } = columna('Valor de Verdad', 'Lo verdadero e inmutable');
        expect(seguro).toBe(false);
        expect(filas).toEqual([]);
    });

    it('entre categorías de la misma tabla usa la misma posición, y una imagen se toma por su nombre', () => {
        const filas = columna('Constelaciones', 'Dragón').filas;
        expect(filas).toContainEqual({ tabla: 'Caballeros del Zodiaco', texto: 'Shiryu: Caballero de Bronce' });
    });
});
