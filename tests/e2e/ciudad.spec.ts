import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// La Ciudad de la Memoria se abre desde el disco, sin servidor, como lo hace el usuario.
const CARPETA = path.resolve('Ciudad de la Memoria');
const PAGINA = pathToFileURL(path.join(CARPETA, 'ciudad.html')).href;

test.use({ launchOptions: { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] } });

function vigilarErrores(page: Page) {
    const errores: string[] = [];
    page.on('pageerror', e => errores.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
    return errores;
}
async function abrir(page: Page) {
    await page.goto(PAGINA);
    await page.waitForFunction(() => (window as any).ciudad || document.getElementById('error'), null, { timeout: 30_000 });
    await expect(page.locator('#error')).toHaveCount(0);
}

test('la ciudad carga sus datos desde el índice, con pisos, torres y pedestales', async ({ page }) => {
    const errores = vigilarErrores(page);
    await abrir(page);
    const estado = await page.evaluate(() => {
        const c = (window as any).ciudad, e = c.edificios[0];
        return {
            three: (window as any).THREE.REVISION,
            avisos: c.avisos, nombre: e.nombre, pisos: e.n, torres: e.torres.length,
            elementos: e.puntos.filter((p: any) => p.tipo === 'elemento').length,
            enlaces: e.puntos.filter((p: any) => p.tipo === 'enlace').length,
            imagenes: Object.keys((window as any).IMAGENES_CIUDAD || {}).length
        };
    });
    expect(estado).toEqual({ three: '170', avisos: [], nombre: 'Elementos de la tabla periódica', pisos: 3, torres: 4, elementos: 56, enlaces: 12, imagenes: 36 });
    expect(errores).toEqual([]);
});

test('la portada lleva a cada piso y la tarjeta muestra el elemento cercano', async ({ page }) => {
    const errores = vigilarErrores(page);
    await abrir(page);
    await page.getByRole('button', { name: 'Elementos de la tabla periódica · piso 2' }).click();
    await expect(page.locator('#lugar')).toContainText('piso 2 — Icosióctada 2');
    // El 42 (Molibdeno) es la referencia del fondo del piso 2: pararse frente a su pedestal.
    await page.evaluate(() => {
        const c = (window as any).ciudad, p = c.edificios[0].puntos.find((q: any) => q.el && q.el.numero === 42);
        Object.assign(c.jugador, { x: p.x, z: p.z + 1.5, y: 6, suelo: 6 });
    });
    await expect(page.locator('#tarjeta')).toContainText('42. Molibdeno');
    await expect(page.locator('#tarjeta')).toContainText('Cuando surfeé en las playas de Toronto.');
    expect(errores).toEqual([]);
});

test('física: la pila de cajas se cae al golpearla y un átomo rebota en un pedestal', async ({ page }) => {
    const errores = vigilarErrores(page);
    await abrir(page);
    await page.waitForTimeout(2000);   // que los objetos se asienten
    const resultado = await page.evaluate(async () => {
        const c = (window as any).ciudad, e = c.edificios[0], espera = (ms: number) => new Promise(r => setTimeout(r, ms));
        const cajas = c.objetos.filter((o: any) => o.tipo === 'caja').slice(0, 3);
        const antes = cajas.map((o: any) => +o.y.toFixed(1) + 0);   // + 0 convierte -0 en 0
        const sitio = cajas.map((o: any) => ({ x: o.x, z: o.z }));
        // pararse por fuera de la pila, mirándola, y golpear
        const base = cajas[0], dx = base.x - e.bx, dz = base.z - e.bz, d = Math.hypot(dx, dz);
        const x = base.x + dx / d * 1.6, z = base.z + dz / d * 1.6;
        Object.assign(c.jugador, { x, z, y: 0, suelo: 0, yaw: Math.atan2(-(base.x - x), -(base.z - z)), pitch: 0.05 });
        await espera(300); c.golpear(); await espera(3500);
        const movidas = cajas.map((o: any, i: number) => Math.hypot(o.x - sitio[i].x, o.z - sitio[i].z));
        const alturaMinima = Math.min(...cajas.map((o: any) => o.y));
        // lanzar un átomo del piso 1 contra el pedestal del 1: debe quedar del lado desde donde vino
        const at = c.objetos.find((o: any) => o.tipo === 'atomo' && Math.hypot(o.x - e.bx, o.z - e.bz) < 7);
        const ped = e.puntos.find((q: any) => q.tipo === 'elemento' && q.g === 0 && q.el.numero === 1);
        at.cuerpo.position.set(ped.x + (e.bx - ped.x) * 0.25, 0.4, ped.z + (e.bz - ped.z) * 0.25);
        const ux = ped.x - at.cuerpo.position.x, uz = ped.z - at.cuerpo.position.z, L = Math.hypot(ux, uz);
        at.cuerpo.velocity.set(ux / L * 12, 0, uz / L * 12); at.cuerpo.wakeUp();
        await espera(2500);
        const lado = ((at.x - ped.x) * ux + (at.z - ped.z) * uz) / L;   // negativo: rebotó
        return { antes, movidas, alturaMinima, lado };
    });
    expect(resultado.antes).toEqual([0, 0.6, 1.2]);
    // El golpe derriba la pila: las cajas se desplazan (dónde caen exactamente varía) y ninguna atraviesa el suelo.
    expect(Math.max(...resultado.movidas)).toBeGreaterThan(0.5);
    expect(resultado.alturaMinima).toBeGreaterThan(-0.05);
    expect(resultado.lado).toBeLessThan(-0.7);
    expect(errores).toEqual([]);
});

test('los modelos 3D cargan desde el disco y la portada da los créditos CC-BY', async ({ page }) => {
    const errores = vigilarErrores(page);
    await abrir(page);
    // La estatua del cobalto es un modelo con esqueleto: cuando aparece, los modelos ya se leyeron.
    // («escena» es una declaración compartida de los scripts clásicos, no una propiedad de window: va como texto)
    await page.waitForFunction('(() => { let hay = false; escena.traverse(o => { if (o.isSkinnedMesh) hay = true; }); return hay; })()', null, { timeout: 20_000 });
    const modelos = await page.evaluate(() => Object.keys((window as any).MODELOS_CIUDAD).sort());
    expect(modelos).toEqual(['fuente', 'hombre', 'koala']);
    // La estatua del cobalto repite su animación «Man_Idle»: sus huesos cambian de un momento a otro.
    const huesosQueSeMueven = await page.evaluate(`(async () => {
        let piel = null; escena.traverse(o => { if (o.isSkinnedMesh) piel = o; });
        const foto = () => piel.skeleton.bones.map(h => h.quaternion.toArray().map(v => v.toFixed(4)).join());
        const antes = foto(); await new Promise(r => setTimeout(r, 1500)); const despues = foto();
        return antes.filter((v, i) => v !== despues[i]).length;
    })()`);
    expect(huesosQueSeMueven).toBeGreaterThan(0);
    await expect(page.locator('#creditos')).toContainText('«Koala», de Poly by Google (CC-BY 3.0');
    await expect(page.locator('#creditos')).not.toContainText('Quaternius');   // CC0: no exige crédito
    expect(errores).toEqual([]);
});

test('un archivo de datos con un error de escritura avisa cuál es', async ({ page }) => {
    await page.route('**/datos/tabla-periodica/piso-2.js', ruta => ruta.fulfill({ contentType: 'text/javascript', body: 'CIUDAD_DATO = { "nombre": ' }));
    await page.goto(PAGINA);
    await expect(page.locator('#error')).toContainText('piso-2.js');
});

test('el revisor de datos no encuentra errores', async () => {
    const { revisar } = await import(pathToFileURL(path.join(CARPETA, 'herramientas', 'revisar-datos.mjs')).href);
    const { errores } = revisar();
    expect(errores).toEqual([]);
});
