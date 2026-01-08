import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import runtimeEnv from 'vite-plugin-runtime-env';
import packageJson from './package.json';
import * as path from 'node:path';

export default defineConfig({
  envDir: '..',
  envPrefix: 'WEB_',
  plugins: [vue(), tailwindcss(), runtimeEnv()],
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
