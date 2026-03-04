import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addComponentsDir,
  addImportsDir,
  addPlugin,
  addServerHandler,
  addVitePlugin,
  createResolver,
  defineNuxtModule,
  extendPages,
} from '@nuxt/kit';
import { updateSiteConfig } from 'nuxt-site-config-kit';
import tailwindcss from '@tailwindcss/vite';

const { resolve } = createResolver(import.meta.url);

export interface ModuleOptions {
  serverApiUrl?: string;
  publicApiUrl?: string;
  siteUrl?: string;
  siteName?: string;
  siteDescription?: string;
  fallbackLocale?: string;
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@mr-pixel-kg/booking',
    configKey: 'booking',
    compatibility: { nuxt: '>=4.0.0' },
  },
  defaults: {
    serverApiUrl: '',
    publicApiUrl: '',
    siteUrl: '',
    siteName: 'mpXappointment',
    siteDescription: 'Online appointment booking',
    fallbackLocale: 'de',
  },
  moduleDependencies: {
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
    '@nuxtjs/seo': {},
    '@pinia/nuxt': {},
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
  setup(options, nuxt) {
    const runtimeDir = resolve('./runtime');

    nuxt.options.build.transpile.push(runtimeDir);

    const dedupe = ['vue', 'pinia', '@vueuse/core', 'reka-ui', 'vue-sonner'];
    nuxt.options.vite.resolve ??= {};
    nuxt.options.vite.resolve.dedupe ??= [];
    for (const dep of dedupe) {
      if (!nuxt.options.vite.resolve.dedupe.includes(dep)) {
        nuxt.options.vite.resolve.dedupe.push(dep);
      }
    }

    nuxt.options.vite.ssr ??= {};
    const noExternal = (nuxt.options.vite.ssr.noExternal ??= []) as string[];
    for (const pkg of ['reka-ui', 'vue-sonner', 'lucide-vue-next', '@vueuse/core']) {
      if (!noExternal.includes(pkg)) noExternal.push(pkg);
    }

    addImportsDir(resolve('./runtime/composables'));
    addImportsDir(resolve('./runtime/utils'));
    addImportsDir(resolve('./runtime/stores'));
    addImportsDir(resolve('./runtime/types'));

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
    });

    addServerHandler({
      route: '/_health/liveness',
      handler: resolve('./runtime/server/routes/_health/liveness.get'),
    });
    addServerHandler({
      route: '/_health/readiness',
      handler: resolve('./runtime/server/routes/_health/readiness.get'),
    });

    nuxt.options.runtimeConfig.apiBaseUrl =
      options.serverApiUrl || nuxt.options.runtimeConfig.apiBaseUrl || '';
    nuxt.options.runtimeConfig.public.apiBaseUrl =
      options.publicApiUrl || nuxt.options.runtimeConfig.public.apiBaseUrl || '';
    nuxt.options.runtimeConfig.public.siteUrl =
      options.siteUrl || nuxt.options.runtimeConfig.public.siteUrl || '';

    const appPkgPath = join(nuxt.options.rootDir, 'package.json');

    nuxt.options.runtimeConfig.public.appVersion =
      JSON.parse(readFileSync(appPkgPath, 'utf-8')).version || '0.0.0';

    const nuxtOpts = nuxt.options as unknown as Record<string, Record<string, unknown>>;
    const i18nConfig = (nuxtOpts.i18n ??= {});
    i18nConfig.defaultLocale ??= options.fallbackLocale;
    const browserDetect = (i18nConfig.detectBrowserLanguage ??= {}) as Record<string, unknown>;
    browserDetect.fallbackLocale ??= options.fallbackLocale;

    nuxt.hook('i18n:registerModule', (register) => {
      register({
        langDir: resolve('./runtime/i18n/locales'),
        locales: [
          { code: 'en', file: 'en.json' },
          { code: 'de', file: 'de.json' },
        ],
      });
    });

    if (nuxt._siteConfig) {
      updateSiteConfig({
        _context: '@mr-pixel-kg/booking',
        url: options.siteUrl,
        name: options.siteName,
        description: options.siteDescription,
      });
    }

    const ogImageConfig = (nuxtOpts.ogImage ??= {});
    const ogDefaults = (ogImageConfig.defaults ??= {}) as Record<string, unknown>;
    ogDefaults.component ??= 'Booking';
    ogDefaults.width ??= 1200;
    ogDefaults.height ??= 630;

    const appTailwindCss = join(nuxt.options.srcDir, 'assets/css/tailwind.css');
    if (existsSync(appTailwindCss)) {
      nuxt.options.css.push(appTailwindCss);
    } else {
      nuxt.options.css.push(resolve('./runtime/assets/css/tailwind.css'));
    }

    addVitePlugin(tailwindcss());

    nuxt.options.pages = true;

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
