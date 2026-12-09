import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, watch as fsWatch, writeFileSync } from 'node:fs';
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

type ModuleLogger = ReturnType<typeof useLogger>;

function readCachedOgSecret(cacheFile: string): string | null {
  if (!existsSync(cacheFile)) return null;
  const cached = readFileSync(cacheFile, 'utf8').trim();
  return cached.length === 64 ? cached : null;
}

function persistOgSecret(cacheDir: string, cacheFile: string, secret: string): void {
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(cacheFile, secret, { mode: 0o600 });
}

function resolveOgImageSecret(rootDir: string, log: ModuleLogger): string {
  const cacheDir = join(rootDir, 'node_modules', '.cache', 'mpxappointment-booking');
  const cacheFile = join(cacheDir, 'og-secret');

  const cached = readCachedOgSecret(cacheFile);
  if (cached) return cached;

  const fresh = randomBytes(32).toString('hex');
  try {
    persistOgSecret(cacheDir, cacheFile, fresh);
  } catch (err) {
    log.warn(
      `Could not persist og-image secret to ${cacheFile} (${(err as Error).message}). Using in-memory secret; signed URLs will rotate on restart.`,
    );
  }
  return fresh;
}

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
    resumeEnabled: true,
    resumeTtlMs: 1000 * 60 * 60 * 24 * 7,
  },
  moduleDependencies: {
    '@nuxtjs/i18n': {
      defaults: {
        defaultLocale: 'de',
        langDir: resolve('./runtime/i18n/locales'),
        locales: [
          { code: 'en', name: 'English', file: resolve('./runtime/i18n/locales/en.json') },
          { code: 'de', name: 'Deutsch', file: resolve('./runtime/i18n/locales/de.json') },
        ],
        strategy: 'no_prefix',
        detectBrowserLanguage: {
          useCookie: true,
          cookieKey: 'i18n_locale',
          fallbackLocale: 'de',
        },
      },
    },
    '@nuxtjs/seo': {},
    '@pinia/nuxt': {},
    'pinia-plugin-persistedstate/nuxt': {},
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

    nuxt.options.vite.optimizeDeps ??= {};
    nuxt.options.vite.optimizeDeps.entries ??= [];
    const optimizeEntries = Array.isArray(nuxt.options.vite.optimizeDeps.entries)
      ? nuxt.options.vite.optimizeDeps.entries
      : [nuxt.options.vite.optimizeDeps.entries];
    const moduleEntryGlob = resolve('./runtime/**/*.{vue,ts}');
    if (!optimizeEntries.includes(moduleEntryGlob)) {
      optimizeEntries.push(moduleEntryGlob);
    }
    nuxt.options.vite.optimizeDeps.entries = optimizeEntries;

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
    nuxt.options.runtimeConfig.public.bookingResumeEnabled = options.resumeEnabled ?? true;
    nuxt.options.runtimeConfig.public.bookingResumeTtlMs =
      options.resumeTtlMs ?? 1000 * 60 * 60 * 24 * 7;
    const enablePreviewPage =
      options.enablePreviewPage ?? process.env.BOOKING_ENABLE_PREVIEW_PAGE === 'true';
    const enableEmbed = options.embedEnabled ?? false;
    nuxt.options.runtimeConfig.public.siteName =
      options.siteName || nuxt.options.runtimeConfig.public.siteName || 'mpXappointment';
    nuxt.options.runtimeConfig.public.siteDescription =
      options.siteDescription || nuxt.options.runtimeConfig.public.siteDescription || '';

    if (nuxt._siteConfig) {
      updateSiteConfig({
        _context: '@mr-pixel-kg/mpxappointment-booking',
        url: options.siteUrl,
        name: options.siteName,
        description: options.siteDescription,
      });
    }
    const opts = nuxt.options as unknown as Record<string, Record<string, unknown>>;
    const ogConfig = opts.ogImage || (opts.ogImage = {});
    const ogSecurity = (ogConfig.security ??= {}) as Record<string, unknown>;
    ogSecurity.secret ??=
      process.env.NUXT_OG_IMAGE_SECRET || resolveOgImageSecret(nuxt.options.rootDir, logger);
    ogConfig.defaults ??= {};
    (ogConfig.defaults as Record<string, unknown>).component ??= 'Booking';
    (ogConfig.defaults as Record<string, unknown>).width ??= 1200;
    (ogConfig.defaults as Record<string, unknown>).height ??= 630;

    nuxt.options.css.push(resolve('./runtime/assets/css/tailwind.css'));

    const appTailwindCss = join(nuxt.options.srcDir, 'assets/css/tailwind.css');
    if (existsSync(appTailwindCss)) {
      nuxt.options.css.push(appTailwindCss);
    }

    addVitePlugin(tailwindcss() as Parameters<typeof addVitePlugin>[0]);

    if (enableEmbed && nuxt.options.dev) {
      const embedOutDir = resolve('./runtime/public/embed');
      const embedWidgetEntry = resolve('./embed/widget/index.ts');
      const embedSdkEntry = resolve('./embed/sdk/index.ts');
      const embedWatchDirs = [resolve('./embed/widget'), resolve('./embed/sdk')];

      async function buildEmbeds() {
        const { build } = await import('vite');
        const shared = {
          outDir: embedOutDir,
          emptyOutDir: false,
          target: 'es2020' as const,
          minify: false as const,
        };
        await build({
          configFile: false,
          logLevel: 'warn',
          build: {
            ...shared,
            lib: {
              entry: embedWidgetEntry,
              formats: ['iife'] as const,
              name: 'MpxappointmentBookingWidget',
              fileName: () => 'mpxappointment-booking-widget.js',
            },
          },
        });
        await build({
          configFile: false,
          logLevel: 'warn',
          build: {
            ...shared,
            lib: {
              entry: embedSdkEntry,
              formats: ['iife'] as const,
              name: 'MpxappointmentBooking',
              fileName: () => 'mpxappointment-booking-embed.js',
            },
          },
        });
      }

      addVitePlugin({
        name: 'mpxappointment-embed-dev',
        apply: 'serve',
        configureServer() {
          let building = false;
          let queued = false;
          const rebuild = async () => {
            if (building) {
              queued = true;
              return;
            }
            building = true;
            try {
              await buildEmbeds();
              logger.success('Embed scripts rebuilt');
            } catch (e) {
              logger.error('Embed build failed:', e);
            }
            building = false;
            if (queued) {
              queued = false;
              rebuild();
            }
          };

          rebuild();

          for (const dir of embedWatchDirs) {
            if (existsSync(dir)) {
              fsWatch(dir, { recursive: true }, (_event, filename) => {
                if (filename && !filename.endsWith('~')) rebuild();
              });
            }
          }
        },
      } as Parameters<typeof addVitePlugin>[0]);
    }

    nuxt.options.pages = true;

    nuxt.hook('app:resolve', (app) => {
      app.mainComponent ||= resolve('./runtime/app.vue');
      app.errorComponent ||= resolve('./runtime/error.vue');
      for (const name of ['default', 'embed']) {
        app.layouts[name] ||= {
          file: resolve(`./runtime/layouts/${name}.vue`),
          name,
        };
      }
    });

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
        {
          name: 'group-booking',
          path: routeConfig?.groupBooking ?? '/g/:token',
          file: 'group-booking.vue',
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

      pages.push({
        name: 'booking-health-render',
        path: '/_health/render',
        file: resolve('./runtime/pages/health-render.vue'),
      });

      if (enablePreviewPage) {
        pages.push({
          name: 'booking-preview',
          path: '/__preview',
          file: resolve('./runtime/pages/preview.vue'),
        });
      }

      if (enableEmbed) {
        const embedPath = options.organizationSlug
          ? '/embed/:calendarSlug/:formSlug'
          : '/embed/:orgSlug/:calendarSlug/:formSlug';

        pages.push({
          name: 'booking-embed',
          path: embedPath,
          file: resolve('./runtime/pages/embed.vue'),
        });

        pages.push({
          name: 'booking-group-embed',
          path: '/embed/g/:token',
          file: resolve('./runtime/pages/embed-group.vue'),
        });
      }
    });

    if (enableEmbed) {
      addServerHandler({
        middleware: true,
        handler: resolve('./runtime/server/middleware/embed-headers'),
      });

      addServerHandler({
        route: '/api/embed/book/**',
        handler: resolve('./runtime/server/routes/api/embed/book/[...path]'),
      });

      addServerHandler({
        route: '/api/embed/group-book/**',
        handler: resolve('./runtime/server/routes/api/embed/group-book/[...path]'),
      });
    }

    addPlugin(resolve('./runtime/plugins/register-components'));
    addPlugin(resolve('./runtime/plugins/ssr-width'));
    addPlugin(resolve('./runtime/plugins/title-template'));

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
    bookingResumeEnabled: boolean;
    bookingResumeTtlMs: number;
  }
  interface RuntimeConfig {
    apiBaseUrl: string;
    bookingRegistrySecret: string;
    bookingRegistryEnabled: boolean;
  }
}
