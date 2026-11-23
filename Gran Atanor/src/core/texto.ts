// Texto de las sombras: emojis en color y división en caracteres visibles.

// Un emoji que no trae selector de variación puede salir en blanco y negro: el lienzo toma el primer
// tipo de letra que lo tiene, y «Segoe UI Symbol» dibuja, p. ej., las fases de la Luna sin color
// (y la luna nueva parece llena). U+FE0F pide la versión en color; U+FE0E (texto) se respeta.
// No se toca un emoji que sigue en una secuencia (tono de piel, unión ZWJ, banderas).
const EMOJI_SIN_SELECTOR = /(?!\p{Emoji_Modifier}|\p{Regional_Indicator})(\p{Emoji_Presentation})(?![︎️‍]|\p{Emoji_Modifier})/gu;

export function conPresentacionEmoji(texto: string): string {
    return texto.replace(EMOJI_SIN_SELECTOR, '$1️');
}

/**
 * Divide un texto en lo que se ve como un carácter (grafema): un emoji con su selector o una letra con
 * su tilde quedan juntos. Sirve para el estilo luliano, que dibuja carácter por carácter.
 */
export function grafemas(texto: string): string[] {
    if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
        return [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(texto)].map(s => s.segment);
    }
    return Array.from(texto);
}
