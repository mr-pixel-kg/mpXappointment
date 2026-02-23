import eslint from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';
import vueI18n from '@intlify/eslint-plugin-vue-i18n';

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/.nuxt/**',
      '**/.output/**',
      '**/public/**',
      '**/*.min.js',
      '**/auto-imports.d.ts',
      '**/components.d.ts',
      '**/vite-env.d.ts',
      '**/i18n.d.ts',
    ],
  },

  eslint.configs.recommended,
  tseslint.configs.recommended,
  tseslint.configs.stylistic,
  pluginVue.configs['flat/recommended'],

  {
    plugins: {
      'better-tailwindcss': betterTailwindcss,
    },
    settings: {
      'better-tailwindcss': { entryPoint: 'src/style.css' },
    },
    rules: {
      'better-tailwindcss/enforce-consistent-class-order': 'off',
      'better-tailwindcss/no-duplicate-classes': 'warn',
      'better-tailwindcss/no-unnecessary-whitespace': 'warn',
      'better-tailwindcss/no-conflicting-classes': 'warn',
    },
  },

  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2021,
      },
    },
  },

  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.vue'],
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'no-useless-assignment': 'off',
    },
  },

  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],

      'vue/multi-word-component-names': 'off',
      'vue/require-default-prop': 'off',
      'vue/no-v-html': 'off',
    },
  },

  {
    files: ['src/**/*.{js,ts,vue}'],
    ignores: ['src/components/ui/**'],
    plugins: { 'vue-i18n': vueI18n },
    rules: {
      'vue-i18n/no-raw-text': [
        'warn',
        {
          ignorePattern: '^[\\s*+()\\[\\]{}|&:;,./\\\\#@!?<>=\\-_\'"`~^$%0-9]*$',
          ignoreNodes: ['md-icon', 'v-icon', 'Icon'],
        },
      ],
    },
    settings: {
      'vue-i18n': {
        localeDir: './src/i18n/locales/*.{json,json5,yaml,yml}',
      },
    },
  },

  eslintPluginPrettierRecommended,
);
