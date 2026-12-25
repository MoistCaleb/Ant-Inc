import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: easy to share, host anywhere, or open directly.
export default defineConfig({ base: './', plugins: [viteSingleFile()], test: { testTimeout: 30000 } });
