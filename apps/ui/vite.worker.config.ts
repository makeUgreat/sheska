import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const rootDir = fileURLToPath(new URL('.', import.meta.url));
  const env = loadEnv(mode, rootDir, '');
  const apiBaseUrl = process.env.VITE_API_BASE_URL ?? env.VITE_API_BASE_URL ?? '';
  const siteUrl = process.env.VITE_SITE_URL ?? env.VITE_SITE_URL ?? '';

  return {
    publicDir: false,
    resolve: {
      conditions: ['workerd', 'worker', 'import', 'module', 'default'],
    },
    define: {
      __WORKER_API_BASE_URL__: JSON.stringify(apiBaseUrl),
      __WORKER_SITE_URL__: JSON.stringify(siteUrl),
    },
    build: {
      ssr: 'worker/index.ts',
      outDir: 'dist/worker',
      emptyOutDir: true,
      minify: true,
      target: 'es2022',
      rollupOptions: {
        output: {
          format: 'es',
          entryFileNames: 'index.js',
        },
      },
    },
    ssr: {
      noExternal: true,
      resolve: {
        conditions: ['workerd', 'worker', 'import', 'module', 'default'],
      },
    },
  };
});
