import withNuxt from './.nuxt/eslint.config.mjs';
import vueI18n from '@intlify/eslint-plugin-vue-i18n';

export default withNuxt(
  {
    ignores: ['module/src/runtime/components/ui/**'],
  },
  {
    rules: {
      'vue/require-default-prop': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
      'vue/html-self-closing': [
        'warn',
        {
          html: { void: 'any', normal: 'always', component: 'always' },
          svg: 'always',
          math: 'always',
        },
      ],
    },
  },
  {
    files: ['module/**/*.{js,ts,vue}'],
    ignores: ['module/src/runtime/components/ui/**', 'module/src/runtime/pages/preview.vue'],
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
        localeDir: './module/src/runtime/i18n/locales/*.{json,json5,yaml,yml}',
      },
    },
  },
);
