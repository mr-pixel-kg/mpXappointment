import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  defineNuxtModule,
  createResolver,
  addComponentsDir,
  addPlugin,
  addVitePlugin,
  extendPages,
} from '@nuxt/kit';
import tailwindcss from '@tailwindcss/vite';

const { resolve } = createResolver(import.meta.url);

export default defineNuxtModule({
  meta: {
    name: '@mr-pixel-kg/booking-theme',
    configKey: 'bookingTheme',
    compatibility: { nuxt: '>=4.0.0' },
  },
  defaults: {},
  moduleDependencies: {
    '@mr-pixel-kg/booking-core': {},
    '@nuxtjs/i18n': {
      defaults: {
        locales: [
          { code: 'en', name: 'English' },
          { code: 'de', name: 'Deutsch' },
        ],
        strategy: 'no_prefix',
        detectBrowserLanguage: {
          useCookie: true,
          cookieKey: 'i18n_locale',
        },
      },
    },
    '@nuxtjs/robots': {
      defaults: {
        disallow: ['/confirm/', '/cancel/'],
      },
    },
    'shadcn-nuxt': {
      defaults: {
        prefix: '',
        componentDir: resolve('./runtime/components/ui'),
      },
    },
  },
  setup(_options, nuxt) {
    nuxt.options.build.transpile.push(resolve('./runtime'));

    const dedupe = ['vue', 'reka-ui', '@vueuse/core', 'vue-sonner'];
    nuxt.options.vite.resolve ??= {};
    nuxt.options.vite.resolve.dedupe ??= [];
    for (const dep of dedupe) {
      if (!nuxt.options.vite.resolve.dedupe.includes(dep)) {
        nuxt.options.vite.resolve.dedupe.push(dep);
      }
    }

    nuxt.options.pages = true;

    nuxt.hook('i18n:registerModule', (register) => {
      register({
        langDir: resolve('./runtime/i18n/locales'),
        locales: [
          { code: 'en', file: 'en.json' },
          { code: 'de', file: 'de.json' },
        ],
      });
    });

    const nuxtOpts = nuxt.options as unknown as Record<string, Record<string, unknown>>;
    const ogImageConfig = (nuxtOpts.ogImage ??= {});
    const ogDefaults = (ogImageConfig.defaults ??= {}) as Record<string, unknown>;
    ogDefaults.component ??= 'Booking';
    ogDefaults.width ??= 1200;
    ogDefaults.height ??= 630;

    nuxt.options.css.push(resolve('./runtime/assets/css/tailwind.css'));

    const appThemeCss = join(nuxt.options.srcDir, 'assets/css/theme.css');
    if (existsSync(appThemeCss)) {
      nuxt.options.css.push(appThemeCss);
    }

    addVitePlugin(tailwindcss());

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
    });

    nuxt.hook('app:resolve', (app) => {
      app.mainComponent ||= resolve('./runtime/app.vue');
      app.errorComponent ||= resolve('./runtime/error.vue');
      if (!app.layouts['default']) {
        app.layouts['default'] = {
          file: resolve('./runtime/layouts/default.vue'),
          name: 'default',
        };
      }
    });

    extendPages((pages) => {
      pages.push(
        {
          name: 'home',
          path: '/',
          file: resolve('./runtime/pages/index.vue'),
        },
        {
          name: 'booking-form',
          path: '/:orgSlug/:calendarSlug/:formSlug',
          file: resolve('./runtime/pages/booking-form.vue'),
        },
        {
          name: 'booking-confirm',
          path: '/confirm/:token',
          file: resolve('./runtime/pages/confirm.vue'),
        },
        {
          name: 'booking-cancel',
          path: '/cancel/:token',
          file: resolve('./runtime/pages/cancel.vue'),
        },
      );
    });

    addPlugin(resolve('./runtime/plugins/register-components'));
    addPlugin(resolve('./runtime/plugins/ssr-width'));
  },
});
