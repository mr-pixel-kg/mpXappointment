import withNuxt from './.nuxt/eslint.config.mjs';
import vueI18n from '@intlify/eslint-plugin-vue-i18n';

export default withNuxt(
  {
    ignores: ['modules/booking-theme/src/runtime/components/ui/**'],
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
    files: ['modules/**/*.{js,ts,vue}'],
    ignores: ['modules/booking-theme/src/runtime/components/ui/**'],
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
        localeDir: './modules/booking-theme/src/runtime/i18n/locales/*.{json,json5,yaml,yml}',
      },
    },
  },
);
