import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { parts } from './scripts/parts.js';

const root = fileURLToPath(new URL('.', import.meta.url));
// A relative base, so the site also works in a subfolder such as GitHub Pages.
export default defineConfig({ base: './', plugins: [parts(root)], server: { port: 5180 }, preview: { port: 5181 }, build: { target: 'es2022', chunkSizeWarningLimit: 900 } });
