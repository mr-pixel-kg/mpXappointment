import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import { viteEnvs } from 'vite-envs';
import * as path from 'node:path';

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    viteEnvs({
      declarationFile: path.resolve(__dirname, '../'),
      computedEnv: async ({ resolvedConfig, declaredEnv }) => {
        const fs = await import('node:fs/promises');
        const packageJsonPath = path.join(resolvedConfig.root, 'package.json');
        const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
        return {
          WEB_VERSION: packageJson.version,
          WEB_BUILD_TIME: new Date().toISOString(),
          WEB_API_URL: declaredEnv.WEB_API_URL || 'http://localhost:8000',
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
