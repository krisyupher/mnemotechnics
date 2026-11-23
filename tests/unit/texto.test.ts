import { describe, expect, it } from 'vitest';
import { conPresentacionEmoji, grafemas } from '../../Gran Atanor/src/core';

const puntos = (s: string) => [...s].map(c => c.codePointAt(0)!.toString(16));

describe('conPresentacionEmoji', () => {
    it('pide en color las fases de la Luna escritas sin selector', () => {
        expect(puntos(conPresentacionEmoji('🌑 Luna nueva')).slice(0, 2)).toEqual(['1f311', 'fe0f']);
    });

    it('no duplica el selector ni toca los símbolos pedidos como texto', () => {
        expect(conPresentacionEmoji('🌕️')).toBe('🌕️');
        expect(conPresentacionEmoji('♈︎ Aries')).toBe('♈︎ Aries');
    });

    it('deja igual las letras, los símbolos que no son emoji y las secuencias', () => {
        expect(conPresentacionEmoji('Tiféret ☉ ♂ 🜃')).toBe('Tiféret ☉ ♂ 🜃');
        expect(conPresentacionEmoji('🇨🇴')).toBe('🇨🇴');
        expect(conPresentacionEmoji('👍🏽')).toBe('👍🏽');
        expect(conPresentacionEmoji('👩‍💻')).toBe('👩‍💻️');
    });
});

describe('grafemas', () => {
    it('mantiene juntos un emoji y su selector, y una letra con su tilde', () => {
        expect(grafemas('🌑️ Luna')).toEqual(['🌑️', ' ', 'L', 'u', 'n', 'a']);
        expect(grafemas('é')).toEqual(['é']);
    });
});
