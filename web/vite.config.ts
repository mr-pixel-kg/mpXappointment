import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import runtimeEnv from 'vite-plugin-runtime-env';

export default defineConfig({
  envDir: '..',
  envPrefix: 'WEB_',
  plugins: [vue(), tailwindcss(), runtimeEnv()],
});
