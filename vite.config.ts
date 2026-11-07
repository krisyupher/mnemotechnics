import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

const raiz = resolve(__dirname, 'Gran Atanor');
// Atanor (index.html) y las demás herramientas, que siguen siendo páginas sueltas
const paginas = Object.fromEntries(
    readdirSync(raiz).filter(f => f.endsWith('.html')).map(f => [f.replace(/\.html$/, ''), resolve(raiz, f)])
);

export default defineConfig({
    root: raiz,
    build: {
        outDir: resolve(__dirname, 'dist'),
        emptyOutDir: true,
        rollupOptions: { input: paginas }
    },
    server: { port: 8090, strictPort: true },
    preview: { port: 8090, strictPort: true },
    test: {
        root: __dirname,
        include: ['tests/unit/**/*.test.ts'],
        environment: 'node'
    }
});
