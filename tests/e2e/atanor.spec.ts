import { expect, test, type Page } from '@playwright/test';

// Errores de la página: ninguna prueba debe dejar uno
function vigilarErrores(page: Page) {
    const errores: string[] = [];
    page.on('pageerror', e => errores.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|html2canvas/.test(m.text())) errores.push(m.text()); });
    return errores;
}

test('Atanor arranca con las categorías agrupadas por tabla', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/');
    const grupos = await page.locator('#sel-circulo-libro optgroup').evaluateAll(gs => gs.map(g => g.getAttribute('label')));
    expect(grupos).toContain('Tríada (3)');
    expect(grupos).toContain('Octacontaóctada (88)');
    expect(grupos.at(-1)).toBe('Combinados');
    await expect(page.locator('#sel-tamano-crear option').first()).toHaveText('Díada (2)');
    expect(errores).toEqual([]);
});

test('inserta un círculo desde el selector', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/');
    await page.locator('#sel-circulo-libro').selectOption({ label: 'Zodiaco' });
    await page.getByRole('button', { name: 'Insertar' }).first().click();
    expect(await page.evaluate('circulos.map(c => c.nombre)')).toEqual(['Zodiaco']);
    expect(errores).toEqual([]);
});

test('la dirección ?circulo= abre ese círculo', async ({ page }) => {
    await page.goto('/?circulo=' + encodeURIComponent('Tria Prima'));
    expect(await page.evaluate('circulos.map(c => c.anillos.length)')).toEqual([1]);
});

test('Alineación Astral: la Fe guardada da la reflexión del libro', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/');
    await page.getByRole('button', { name: '☉ Alineación Astral' }).click();
    await page.locator('#alin-guardadas').selectOption({ label: 'Fe' });
    await page.locator('#alin-config').getByRole('button', { name: 'Abrir', exact: true }).click();
    const trabajo = page.locator('#alin-trabajo');
    await expect(trabajo).toContainText('Norte (0°)');
    await expect(trabajo).toContainText('Noreste (60°)');
    await expect(trabajo).toContainText('Noroeste (300°)');
    await expect(trabajo.locator('textarea').nth(1)).toHaveValue(/asco hacia lo real/);
    expect(errores).toEqual([]);
});

test('Alineación Astral: formar un círculo, elegir una sombra y entrar en ella', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: '☉ Alineación Astral' }).click();
    await page.locator('#alin-idea').fill('Prueba');
    await page.locator('#alin-categorias').getByLabel('Tria Prima').check();
    await page.locator('#alin-categorias').getByLabel('Emociones').check();
    await page.getByRole('button', { name: '🌀 Formar círculo' }).click();
    await page.locator('#alin-trabajo select').first().selectOption({ label: 'Alma pasional' });
    // Al elegir una sombra se entra en ella: su columna muestra lo que guarda
    await expect(page.locator('.alin-columna')).toContainText('Superyó');
    await page.locator('.alin-columna label', { hasText: 'Superyó' }).locator('input').check();
    await expect(page.locator('#alin-trabajo')).toContainText('1 tomada(s)');
    const json = await page.evaluate(() => (window as any).alineacionAJSON());
    expect(json.circulos[0]).toEqual({ categoria: 'Tria Prima', sombra: 'Alma pasional', tomado: ['Superyó: Superego'] });
});

test('la dirección ?idea= abre la idea con su ventana', async ({ page }) => {
    await page.goto('/?idea=Fe');
    await expect(page.locator('#ventana-alineacion')).toBeVisible();
    await expect(page.locator('#alin-idea')).toHaveValue('Fe');
});

test('las demás herramientas también se sirven', async ({ page }) => {
    for (const pagina of ['Gematrías', 'Clavis Universalis', 'Mundo de las Sombras', 'De las Ideas a las Palabras', 'Atanor Numérico']) {
        const respuesta = await page.goto('/' + encodeURIComponent(pagina) + '.html');
        expect(respuesta?.status(), pagina).toBe(200);
    }
});
