import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite';
import monacoEditorPlugin from 'vite-plugin-monaco-editor';
import { viteEnvs } from 'vite-envs';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const packageVersion: string = JSON.parse(
  readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'),
).version;

function emitVersionFile(): Plugin {
  return {
    name: 'emit-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: `${JSON.stringify({ version: packageVersion, status: 'ok' })}\n`,
      });
    },
  };
}

export default defineConfig({
  plugins: [
    vue(),
    emitVersionFile(),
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

        return {
          DASHBOARD_VERSION: packageVersion,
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
