// Catálogo: lee los documentos de Círculos/, Combinados/ y Alineaciones/ y los deja listos para usar.
// Lo usan Atanor (src/main.ts) y la sincronización con Obsidian (herramientas/sincronizar-circulos.ts),
// para que los dos entiendan los archivos igual.
import { etiquetaTabla } from './tablas';
import type { Alineacion, Anillo, DocumentoCirculos, Plantilla } from './tipos';

export interface Catalogo {
    categorias: Plantilla[];
    combinados: Plantilla[];
    alineaciones: Alineacion[];
}

const tamano = (p: { anillos: { sombras?: string[] }[] }) => p.anillos[0].sombras?.length ?? 0;

function comprobarFormato(archivo: string, doc: DocumentoCirculos) {
    if (doc.formato !== 'atanor-circulos' || !Array.isArray(doc.circulos)) {
        throw new Error(`${archivo} no tiene el formato "atanor-circulos"`);
    }
}

/**
 * documentos: [nombre de archivo, contenido]. Las categorías se ordenan por tabla y nombre; en un combinado
 * cada anillo { categoria } toma las sombras y el giro de su categoría.
 */
export function construirCatalogo(
    categoriasDocs: [string, DocumentoCirculos][],
    combinadosDocs: [string, DocumentoCirculos][] = [],
    alineacionesDocs: [string, Alineacion][] = []
): Catalogo {
    const categorias: Plantilla[] = [];
    for (const [archivo, doc] of categoriasDocs) {
        comprobarFormato(archivo, doc);
        for (const c of doc.circulos) {
            const anillos = c.anillos.map(a => {
                if (!a.sombras) throw new Error(`${archivo}: la categoría «${c.nombre}» no tiene sombras`);
                return { ...a, sombras: a.sombras, anguloInicial: a.anguloInicial ?? 0 };
            });
            categorias.push({ ...c, anillos, grupo: etiquetaTabla(anillos[0].sombras.length) });
        }
    }
    categorias.sort((a, b) => tamano(a) - tamano(b) || a.nombre.localeCompare(b.nombre, 'es'));
    const porNombre = new Map(categorias.map(c => [c.nombre, c]));

    const combinados: Plantilla[] = [];
    for (const [archivo, doc] of combinadosDocs) {
        comprobarFormato(archivo, doc);
        for (const c of doc.circulos) {
            const anillos: Anillo[] = c.anillos.map(a => {
                if (!a.categoria) {
                    if (!a.sombras) throw new Error(`${archivo}: un anillo de «${c.nombre}» no tiene sombras ni categoría`);
                    return { ...a, sombras: a.sombras, anguloInicial: a.anguloInicial ?? 0 };
                }
                const cat = porNombre.get(a.categoria);
                if (!cat) throw new Error(`${c.nombre}: no existe la categoría «${a.categoria}»`);
                const base = cat.anillos[0];
                return {
                    categoria: cat.nombre, nombre: cat.nombre, nombresAnteriores: cat.nombresAnteriores, radio: a.radio,
                    anguloInicial: a.anguloInicial ?? base.anguloInicial, sombras: base.sombras
                };
            });
            combinados.push({ ...c, anillos, grupo: 'Combinados' });
        }
    }
    const menor = (p: Plantilla) => Math.min(...p.anillos.map(a => a.sombras.length));
    combinados.sort((a, b) => menor(a) - menor(b) || a.nombre.localeCompare(b.nombre, 'es'));

    const alineaciones = alineacionesDocs.map(([archivo, doc]) => {
        if (doc.formato !== 'atanor-alineacion' || !Array.isArray(doc.circulos)) {
            throw new Error(`${archivo} no tiene el formato "atanor-alineacion"`);
        }
        for (const c of doc.circulos) {
            if (!porNombre.has(c.categoria)) throw new Error(`${archivo}: no existe la categoría «${c.categoria}»`);
        }
        return doc;
    }).sort((a, b) => a.idea.localeCompare(b.idea, 'es'));

    return { categorias, combinados, alineaciones };
}

/** Nombre de la sombra i de una categoría: su nota en Obsidian o, si no tiene, el texto antes de ':'. */
export function nombreSombra(cat: Plantilla, i: number): string {
    const a = cat.anillos[0];
    const item = a.items?.[i];
    return item?.nota ? item.nota : String(a.sombras[i]).split(':')[0].trim();
}

/** Problemas de coherencia del catálogo (vacío si todo está bien). */
export function revisarCatalogo({ categorias, combinados, alineaciones }: Catalogo): string[] {
    const problemas: string[] = [];
    const nombres = new Set<string>();
    for (const c of categorias) {
        if (nombres.has(c.nombre)) problemas.push(`Categoría repetida: «${c.nombre}»`);
        nombres.add(c.nombre);
        if (c.anillos.length !== 1) problemas.push(`«${c.nombre}» debe tener un solo anillo`);
        const a = c.anillos[0];
        if (a.items && a.items.length !== a.sombras.length) {
            problemas.push(`«${c.nombre}»: ${a.items.length} items para ${a.sombras.length} sombras`);
        }
        if (a.anguloInicial < 0 || a.anguloInicial >= 360) problemas.push(`«${c.nombre}»: anguloInicial fuera de 0–360`);
    }
    // Una nota de sombra no puede llamarse como una categoría: en Obsidian sería el mismo [[enlace]]
    const notas = new Set(categorias.flatMap(c => (c.anillos[0].items ?? []).filter(Boolean).map(it => it!.nota)));
    for (const n of notas) if (nombres.has(n)) problemas.push(`La sombra «${n}» se llama igual que una categoría`);
    const nombresCombinados = new Set<string>();
    for (const c of combinados) {
        if (nombres.has(c.nombre)) problemas.push(`El combinado «${c.nombre}» se llama igual que una categoría`);
        if (nombresCombinados.has(c.nombre)) problemas.push(`Combinado repetido: «${c.nombre}»`);
        nombresCombinados.add(c.nombre);
        c.anillos.forEach((a, i) => { if (!a.sombras.length) problemas.push(`El anillo ${i + 1} de «${c.nombre}» no tiene sombras`); });
    }
    const porNombre = new Map(categorias.map(c => [c.nombre, c]));
    for (const al of alineaciones) {
        if (nombres.has(al.idea) || notas.has(al.idea)) problemas.push(`La idea «${al.idea}» se llama igual que una categoría o una sombra`);
        for (const c of al.circulos) {
            const cat = porNombre.get(c.categoria);
            if (!cat || !c.sombra) continue;
            const existe = cat.anillos[0].sombras.some((_, i) => nombreSombra(cat, i) === c.sombra);
            if (!existe) problemas.push(`«${al.idea}»: la sombra «${c.sombra}» no está en «${c.categoria}»`);
        }
    }
    return problemas;
}
