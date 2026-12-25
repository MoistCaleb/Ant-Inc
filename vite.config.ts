import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: easy to share, host anywhere, or open directly.
export default defineConfig({ base: './', plugins: [viteSingleFile()] });
