import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'gh-pages-nojekyll',
      closeBundle() {
        const outDir = path.resolve(process.cwd(), 'docs');
        if (fs.existsSync(outDir)) {
          fs.writeFileSync(path.join(outDir, '.nojekyll'), '');
        }
      },
    },
  ],
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1600,
  },
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
