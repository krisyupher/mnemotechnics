import { describe, expect, it } from 'vitest';
import {
    calcularReflexion, distanciaAngular, nombreRumbo, nombreSombra, rotacionParaEje, rumboDeSombra, sombraEnEje,
    type AnilloGirable
} from '../../Gran Atanor/src/core';
import { catalogoReal } from './ayuda';

describe('rumbos', () => {
    it('mide la distancia entre rumbos por el camino más corto', () => {
        expect(distanciaAngular(350, 10)).toBe(20);
        expect(distanciaAngular(0, 180)).toBe(180);
        expect(distanciaAngular(90, 90)).toBe(0);
    });

    it('nombra el rumbo de los ocho más cercano', () => {
        expect(nombreRumbo(0)).toBe('Norte (0°)');
        expect(nombreRumbo(300)).toBe('Noroeste (300°)');
        expect(nombreRumbo(-90)).toBe('Oeste (270°)');
    });

    it('gira un anillo para dejar cualquier sombra en el eje', () => {
        for (const size of [2, 3, 7, 12, 88]) {
            for (const k of [0, 1, size - 1]) {
                const anillo = { size, rotacion: rotacionParaEje(size, k, 180) };
                expect(distanciaAngular(rumboDeSombra(anillo, k), 180)).toBeLessThan(1e-9);
                expect(sombraEnEje(anillo, 180)).toEqual({ indice: k, alineada: true });
            }
        }
    });

    it('no da por alineada una sombra que se quedó a medio camino', () => {
        expect(sombraEnEje({ size: 4, rotacion: Math.PI / 4 }, 0).alineada).toBe(false);
    });
});

// El Método Ícaro, pág. 57, Ilustración 6: la Fe. La reflexión astral debe dar lo que dice el libro (págs. 58–59).
describe('la Fe (Ilustración 6)', () => {
    const catalogo = catalogoReal();
    const fe = catalogo.alineaciones.find(a => a.idea === 'Fe')!;
    const cats = fe.circulos.map(c => catalogo.categorias.find(p => p.nombre === c.categoria)!);
    const anillos: AnilloGirable[] = fe.circulos.map((c, i) => {
        const n = cats[i].anillos[0].sombras.length;
        const k = [...Array(n).keys()].find(j => nombreSombra(cats[i], j) === c.sombra)!;
        return { size: n, rotacion: rotacionParaEje(n, k, fe.eje) };
    });
    const leer = (tolerancia: number) => Object.fromEntries(calcularReflexion(anillos, fe.eje, tolerancia)
        .map(g => [g.grados, g.puntos.map(p => nombreSombra(cats[p.aIdx], p.k))]));

    it('alinea al sur la sombra elegida de cada círculo', () => {
        anillos.forEach((a, i) => expect(nombreSombra(cats[i], sombraEnEje(a, 180).indice)).toBe(fe.circulos[i].sombra));
    });

    it('da al norte lo real, el aire y el asco; al noroeste el alma racional y la ira; al noreste el alma sensitiva y la tristeza', () => {
        expect(leer(1)).toEqual({
            0: ['Lo falso y variable', 'Aire', 'Asco'],
            60: ['Alma sensitiva', 'Tristeza'],
            300: ['Alma racional', 'Ira']
        });
    });

    it('con más tolerancia aparecen alineaciones cercanas que el libro no comenta', () => {
        // El rumbo de un grupo es el de su primera sombra en sentido horario (Alegría 120°, Sol 231°)
        const amplia = leer(10);
        expect(amplia[120]).toEqual(['Alegría', 'Mercurio']);
        expect(amplia[231]).toEqual(['Miedo', 'Sol']);
    });

    it('coincide con las reflexiones guardadas en Fe.json', () => {
        const guardadas = Object.fromEntries((fe.reflexiones ?? []).map(r => [r.grados, r.sombras.map(s => s.sombra)]));
        expect(leer(1)).toEqual(guardadas);
    });
});
