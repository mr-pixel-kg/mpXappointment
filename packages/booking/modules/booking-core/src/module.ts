import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineNuxtModule, createResolver, addImportsDir, addServerHandler } from '@nuxt/kit';
import { updateSiteConfig } from 'nuxt-site-config-kit';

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
    name: '@mr-pixel-kg/booking-core',
    configKey: 'bookingCore',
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
    '@nuxtjs/i18n': {},
    '@nuxtjs/seo': {},
    '@pinia/nuxt': {},
  },
  setup(options, nuxt) {
    const resolver = createResolver(import.meta.url);
    const runtimeDir = resolver.resolve('./runtime');

    nuxt.options.build.transpile.push(runtimeDir);

    const dedupe = ['vue', 'pinia', '@vueuse/core'];
    nuxt.options.vite.resolve ??= {};
    nuxt.options.vite.resolve.dedupe ??= [];
    for (const dep of dedupe) {
      if (!nuxt.options.vite.resolve.dedupe.includes(dep)) {
        nuxt.options.vite.resolve.dedupe.push(dep);
      }
    }

    addImportsDir(resolver.resolve('./runtime/composables'));
    addImportsDir(resolver.resolve('./runtime/utils'));
    addImportsDir(resolver.resolve('./runtime/stores'));
    addImportsDir(resolver.resolve('./runtime/types'));

    addServerHandler({
      route: '/_health/liveness',
      handler: resolver.resolve('./runtime/server/routes/_health/liveness.get'),
    });
    addServerHandler({
      route: '/_health/readiness',
      handler: resolver.resolve('./runtime/server/routes/_health/readiness.get'),
    });

    nuxt.options.runtimeConfig.apiBaseUrl =
      options.serverApiUrl || nuxt.options.runtimeConfig.apiBaseUrl || '';
    nuxt.options.runtimeConfig.public.apiBaseUrl =
      options.publicApiUrl || nuxt.options.runtimeConfig.public.apiBaseUrl || '';
    nuxt.options.runtimeConfig.public.siteUrl =
      options.siteUrl || nuxt.options.runtimeConfig.public.siteUrl || '';

    const appPkgPath = join(nuxt.options.rootDir, 'package.json');
    const appVersion = JSON.parse(readFileSync(appPkgPath, 'utf-8')).version || '0.0.0';
    nuxt.options.runtimeConfig.public.appVersion = appVersion;

    if (nuxt._siteConfig) {
      updateSiteConfig({
        _context: '@mr-pixel-kg/booking-core',
        url: options.siteUrl,
        name: options.siteName,
        description: options.siteDescription,
      });
    }

    const nuxtOpts = nuxt.options as unknown as Record<string, Record<string, unknown>>;
    const i18nConfig = (nuxtOpts.i18n ??= {});
    i18nConfig.defaultLocale ??= options.fallbackLocale;
    const browserDetect = (i18nConfig.detectBrowserLanguage ??= {}) as Record<string, unknown>;
    browserDetect.fallbackLocale ??= options.fallbackLocale;
  },
});
