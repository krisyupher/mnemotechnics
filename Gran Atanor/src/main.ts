// Entrada de Atanor. Carga los estilos y los datos (Círculos/, Alineaciones/ y el estado inicial del
// Módulo de Tablas) y los deja en window para el código heredado (public/legacy/atanor.js), que corre
// después de este módulo. Ese código se va pasando poco a poco a src/ (patrón «estrangulador»).
import './estilos/atanor.css';
import * as Nucleo from './core';
import type { Alineacion, BaseTablas, DocumentoCirculos } from './core';
import estadoInicial from './datos/estado-inicial.json';

const categorias = import.meta.glob<DocumentoCirculos>('../Círculos/*.json', { eager: true, import: 'default' });
const combinados = import.meta.glob<DocumentoCirculos>('../Círculos/Combinados/*.json', { eager: true, import: 'default' });
const alineaciones = import.meta.glob<Alineacion>('../Alineaciones/*.json', { eager: true, import: 'default' });

const catalogo = Nucleo.construirCatalogo(Object.entries(categorias), Object.entries(combinados), Object.entries(alineaciones));
const problemas = Nucleo.revisarCatalogo(catalogo);
if (problemas.length) console.warn('Revisa los círculos:\n' + problemas.join('\n'));

declare global {
    interface Window {
        Nucleo: typeof Nucleo;
        CIRCULOS_LIBRO: Nucleo.Plantilla[];
        ALINEACIONES: Alineacion[];
        ESTADO_INICIAL: { db: BaseTablas; [clave: string]: unknown };
    }
}

window.Nucleo = Nucleo;
window.CIRCULOS_LIBRO = [...catalogo.categorias, ...catalogo.combinados];
window.ALINEACIONES = catalogo.alineaciones;
window.ESTADO_INICIAL = estadoInicial as Window['ESTADO_INICIAL'];
