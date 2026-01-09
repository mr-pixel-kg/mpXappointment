import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { viteEnvs } from 'vite-envs';
import path from 'node:path';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    viteEnvs({
      declarationFile: '.env.declaration',
      computedEnv: ({ resolvedConfig }) => {
        const env = loadEnv(resolvedConfig.mode, path.join(resolvedConfig.root, '..'), 'WEB_');

        const packageJson = JSON.parse(
          readFileSync(path.join(resolvedConfig.root, 'package.json'), 'utf-8'),
        );
        return {
          WEB_VERSION: packageJson.version,
          WEB_API_URL: env.WEB_API_URL || '',
        };
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
