import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  addComponentsDir,
  addImportsDir,
  addPlugin,
  addServerHandler,
  addServerPlugin,
  addVitePlugin,
  createResolver,
  defineNuxtModule,
  extendPages,
  useLogger,
} from '@nuxt/kit';
import { updateSiteConfig } from 'nuxt-site-config-kit';
import tailwindcss from '@tailwindcss/vite';
import type { BookingModuleOptions } from './runtime/types/definitions/module-options';

const { resolve } = createResolver(import.meta.url);

function deriveInstanceId(packageName: string): string {
  const hash = createHash('sha256').update(packageName).digest('hex');
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    '5' + hash.slice(13, 16),
    ((parseInt(hash.slice(16, 18), 16) & 0x3f) | 0x80).toString(16) + hash.slice(18, 20),
    hash.slice(20, 32),
  ].join('-');
}

export type ModuleOptions = BookingModuleOptions;

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@mr-pixel-kg/mpxappointment-booking',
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
    const logger = useLogger('booking');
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

    nuxt.options.nitro.publicAssets ??= [];
    nuxt.options.nitro.publicAssets.push({
      dir: resolve('./runtime/public'),
      maxAge: 60 * 60 * 24 * 365,
      fallthrough: true,
    });

    addImportsDir(resolve('./runtime/composables'));
    addImportsDir(resolve('./runtime/utils'));
    addImportsDir(resolve('./runtime/stores'));
    addImportsDir(resolve('./runtime/types'));

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
    });

    if (!options.disableRedirectMiddleware) {
      addServerHandler({
        middleware: true,
        handler: resolve('./runtime/server/middleware/book-redirect'),
      });
    }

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

    let appPkg: Record<string, string> = {};
    try {
      appPkg = JSON.parse(readFileSync(appPkgPath, 'utf-8'));
    } catch {
      logger.warn('Could not read app package.json at', appPkgPath);
    }
    const appVersion = appPkg.version || '0.0.0';
    const appName = appPkg.name || '';
    nuxt.options.runtimeConfig.public.appVersion = appVersion;
    nuxt.options.runtimeConfig.public.appName = appName;
    nuxt.options.runtimeConfig.public.bookingInstanceId = appName ? deriveInstanceId(appName) : '';

    const modulePkgPath = resolve('../package.json');
    let bookingModuleVersion = '0.0.0';
    try {
      bookingModuleVersion = JSON.parse(readFileSync(modulePkgPath, 'utf-8')).version || '0.0.0';
    } catch (error) {
      logger.warn('Failed to read module package.json version:', error);
    }
    nuxt.options.runtimeConfig.public.bookingModuleVersion = bookingModuleVersion;

    nuxt.options.runtimeConfig.bookingRegistrySecret = options.registrySecret || '';
    nuxt.options.runtimeConfig.bookingRegistryEnabled = options.registryEnabled ?? false;

    nuxt.options.runtimeConfig.public.organizationSlug = options.organizationSlug || '';
    nuxt.options.runtimeConfig.public.bookingRoutes = options.routes ?? {};
    const enablePreviewPage =
      options.enablePreviewPage ?? process.env.BOOKING_ENABLE_PREVIEW_PAGE === 'true';
    nuxt.options.runtimeConfig.public.siteName =
      options.siteName || nuxt.options.runtimeConfig.public.siteName || 'mpXappointment';
    nuxt.options.runtimeConfig.public.siteDescription =
      options.siteDescription || nuxt.options.runtimeConfig.public.siteDescription || '';

    const nuxtOpts = nuxt.options as unknown as Record<string, Record<string, unknown>>;
    const i18nConfig = (nuxtOpts.i18n ??= {});
    i18nConfig.defaultLocale ??= options.fallbackLocale;
    const browserDetect = (i18nConfig.detectBrowserLanguage ??= {}) as Record<string, unknown>;
    browserDetect.fallbackLocale ??= options.fallbackLocale;

    nuxt.hook(
      'i18n:registerModule',
      (
        register: (config: { langDir: string; locales: { code: string; file: string }[] }) => void,
      ) => {
        register({
          langDir: resolve('./runtime/i18n/locales'),
          locales: [
            { code: 'en', file: 'en.json' },
            { code: 'de', file: 'de.json' },
          ],
        });
      },
    );

    if (nuxt._siteConfig) {
      updateSiteConfig({
        _context: '@mr-pixel-kg/mpxappointment-booking',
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

    nuxt.options.css.push(resolve('./runtime/assets/css/tailwind.css'));

    const appTailwindCss = join(nuxt.options.srcDir, 'assets/css/tailwind.css');
    if (existsSync(appTailwindCss)) {
      nuxt.options.css.push(appTailwindCss);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    addVitePlugin(tailwindcss() as any);

    nuxt.options.pages = true;

    nuxt.hook(
      'app:resolve',
      (app: {
        mainComponent?: string;
        errorComponent?: string;
        layouts: Record<string, { file: string; name: string }>;
      }) => {
        app.mainComponent ||= resolve('./runtime/app.vue');
        app.errorComponent ||= resolve('./runtime/error.vue');
        if (!app.layouts['default']) {
          app.layouts['default'] = {
            file: resolve('./runtime/layouts/default.vue'),
            name: 'default',
          };
        }
      },
    );

    extendPages((pages) => {
      const routeConfig = options.routes;

      const modulePages = [
        { name: 'home', path: '/', file: 'index.vue' },
        {
          name: 'booking-form',
          path:
            routeConfig?.bookingForm ??
            (options.organizationSlug
              ? '/:calendarSlug/:formSlug'
              : '/:orgSlug/:calendarSlug/:formSlug'),
          file: 'booking-form.vue',
        },
        {
          name: 'booking-confirm',
          path: routeConfig?.confirm ?? '/confirm/:token',
          file: 'confirm.vue',
        },
        {
          name: 'booking-cancel',
          path: routeConfig?.cancel ?? '/cancel/:token',
          file: 'cancel.vue',
        },
      ];

      for (const modulePage of modulePages) {
        const existsInConsumer = pages.some(
          (p) => p.path === modulePage.path || p.name === modulePage.name,
        );
        if (!existsInConsumer) {
          pages.push({
            name: modulePage.name,
            path: modulePage.path,
            file: resolve(`./runtime/pages/${modulePage.file}`),
          });
        }
      }

      if (enablePreviewPage) {
        pages.push({
          name: 'booking-preview',
          path: '/__preview',
          file: resolve('./runtime/pages/preview.vue'),
        });
      }
    });

    addPlugin(resolve('./runtime/plugins/register-components'));
    addPlugin(resolve('./runtime/plugins/ssr-width'));

    addServerPlugin(resolve('./runtime/server/plugins/booking-registry'));
  },
});

declare module '@nuxt/schema' {
  interface NuxtConfig {
    booking?: Partial<BookingModuleOptions>;
  }
  interface NuxtOptions {
    booking: BookingModuleOptions;
  }
  interface PublicRuntimeConfig {
    apiBaseUrl: string;
    siteUrl: string;
    siteName: string;
    siteDescription: string;
    appVersion: string;
    appName: string;
    bookingInstanceId: string;
    bookingModuleVersion: string;
    organizationSlug: string;
    bookingRoutes: import('./runtime/types/definitions/module-options').BookingRouteConfig;
    enablePreviewPage: boolean;
  }
  interface RuntimeConfig {
    apiBaseUrl: string;
    bookingRegistrySecret: string;
    bookingRegistryEnabled: boolean;
  }
}
