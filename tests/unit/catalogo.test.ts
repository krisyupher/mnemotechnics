import { describe, expect, it } from 'vitest';
import { construirCatalogo, etiquetaTabla, nombreSombra, nombreTabla, revisarCatalogo, type DocumentoCirculos } from '../../Gran Atanor/src/core';
import { catalogoReal } from './ayuda';

describe('tablas', () => {
    it('nombra cada tabla por su número de sombras', () => {
        expect(nombreTabla(3)).toBe('Tríada');
        expect(nombreTabla(88)).toBe('Octacontaóctada');
        expect(nombreTabla(30)).toBe('Tabla de 30');
        expect(etiquetaTabla(12)).toBe('Dodécada (12)');
    });
});

describe('catálogo real (Círculos/, Combinados/, Alineaciones/)', () => {
    const catalogo = catalogoReal();

    it('no tiene problemas de coherencia', () => {
        expect(revisarCatalogo(catalogo)).toEqual([]);
    });

    it('agrupa cada categoría por su tabla y las ordena por tamaño', () => {
        const tamanos = catalogo.categorias.map(c => c.anillos[0].sombras.length);
        expect(tamanos).toEqual([...tamanos].sort((a, b) => a - b));
        const tria = catalogo.categorias.find(c => c.nombre === 'Tria Prima')!;
        expect(tria.grupo).toBe('Tríada (3)');
    });

    it('nunca clasifica una categoría por su origen', () => {
        for (const c of catalogo.categorias) expect(c.grupo).not.toMatch(/libro/i);
    });

    it('resuelve los anillos de los combinados con las sombras de su categoría', () => {
        // Un anillo puede ser una referencia { categoria } o traer sus propias sombras
        const referencias = catalogo.combinados.flatMap(comb => comb.anillos.filter(a => a.categoria).map(a => ({ comb, a })));
        expect(referencias.length).toBeGreaterThan(0);
        for (const { comb, a } of referencias) {
            const cat = catalogo.categorias.find(c => c.nombre === a.categoria);
            expect(cat, `${comb.nombre} → ${a.categoria}`).toBeDefined();
            expect(a.sombras).toBe(cat!.anillos[0].sombras);
        }
    });

    it('las categorías de 88 comparten el giro para quedar alineadas', () => {
        const de88 = catalogo.categorias.filter(c => c.anillos[0].sombras.length === 88);
        expect(de88.length).toBeGreaterThanOrEqual(2);
        expect(new Set(de88.map(c => c.anillos[0].anguloInicial)).size).toBe(1);
    });

    it('carga la idea Fe con sus cinco círculos', () => {
        const fe = catalogo.alineaciones.find(a => a.idea === 'Fe')!;
        expect(fe.circulos.map(c => c.categoria)).toEqual(['Valor de Verdad', 'Tria Prima', 'Elementos', 'Emociones', 'Astros']);
    });

    it('usa la nota de Obsidian como nombre de la sombra', () => {
        const tria = catalogo.categorias.find(c => c.nombre === 'Tria Prima')!;
        expect(tria.anillos[0].sombras.map((_, i) => nombreSombra(tria, i))).toEqual(['Alma racional', 'Alma sensitiva', 'Alma pasional']);
    });
});

describe('construirCatalogo', () => {
    const doc = (nombre: string, sombras: string[]): [string, DocumentoCirculos] =>
        [`${nombre}.json`, { formato: 'atanor-circulos', circulos: [{ nombre, anillos: [{ radio: 200, sombras }] }] }];

    it('rechaza archivos con otro formato', () => {
        expect(() => construirCatalogo([['x.json', { formato: 'otro' } as unknown as DocumentoCirculos]])).toThrow(/atanor-circulos/);
    });

    it('rechaza un combinado que nombra una categoría que no existe', () => {
        const comb: [string, DocumentoCirculos] = ['c.json', { formato: 'atanor-circulos', circulos: [{ nombre: 'C', anillos: [{ radio: 1, categoria: 'Nada' }] }] }];
        expect(() => construirCatalogo([doc('A', ['a', 'b'])], [comb])).toThrow(/Nada/);
    });

    it('avisa de un combinado con un anillo vacío', () => {
        const comb: [string, DocumentoCirculos] = ['c.json', { formato: 'atanor-circulos', circulos: [{ nombre: 'C', anillos: [{ radio: 1, sombras: [] }] }] }];
        expect(revisarCatalogo(construirCatalogo([doc('A', ['a', 'b'])], [comb]))).toContain('El anillo 1 de «C» no tiene sombras');
    });

    it('avisa si una sombra se llama igual que una categoría', () => {
        const [, d] = doc('Agua', ['x', 'y']);
        d.circulos[0].anillos[0].items = [{ nota: 'Agua', orientacion: 'Norte' }, null];
        expect(revisarCatalogo(construirCatalogo([['Agua.json', d]]))).toContain('La sombra «Agua» se llama igual que una categoría');
    });
});
