import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite';
import monacoEditorPlugin from 'vite-plugin-monaco-editor';
import { viteEnvs } from 'vite-envs';
import path from 'node:path';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    VueI18nPlugin({
      include: [path.resolve(__dirname, './src/i18n/locales/**')],
      strictMessage: false,
      escapeHtml: false,
    }),
    (monacoEditorPlugin as unknown as { default: typeof monacoEditorPlugin }).default({
      languageWorkers: ['editorWorkerService', 'html'],
    }),
    viteEnvs({
      declarationFile: '.env.declaration',
      computedEnv: ({ resolvedConfig }) => {
        const env = loadEnv(
          resolvedConfig.mode,
          path.join(resolvedConfig.root, '..', '..'),
          'DASHBOARD_',
        );

        const packageJson = JSON.parse(
          readFileSync(path.join(resolvedConfig.root, 'package.json'), 'utf-8'),
        );
        return {
          DASHBOARD_VERSION: packageJson.version,
          DASHBOARD_API_URL: env.DASHBOARD_API_URL || '',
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
