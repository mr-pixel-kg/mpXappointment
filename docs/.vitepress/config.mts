import { execSync } from 'child_process';
import { transformerTwoslash } from '@shikijs/vitepress-twoslash';
import type { DefaultTheme } from 'vitepress';
import { defineConfig } from 'vitepress';
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons';
import timeline from 'vitepress-markdown-timeline';
import { withMermaid } from 'vitepress-plugin-mermaid';

let gitHash = process.env.GIT_HASH || '';
if (!gitHash) {
  try {
    gitHash = execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    gitHash = 'unknown';
  }
}

const userSidebarEn: DefaultTheme.SidebarItem[] = [
  {
    text: 'User Docs',
    items: [{ text: 'Home', link: '/en/' }],
  },
];

const userSidebarDe: DefaultTheme.SidebarItem[] = [
  {
    text: 'Benutzerhandbuch',
    items: [{ text: 'Startseite', link: '/de/' }],
  },
];

const developerSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Developer Docs',
    items: [
      { text: 'Architecture', link: '/developer/architecture' },
      { text: 'Plugin SDK', link: '/developer/plugin-sdk/' },
    ],
  },
];

const pluginSdkSidebar: DefaultTheme.SidebarItem[] = [
  {
    text: 'Getting Started',
    items: [
      { text: 'Overview', link: '/developer/plugin-sdk/' },
      { text: 'Quick Start', link: '/developer/plugin-sdk/quick-start' },
    ],
  },
  {
    text: 'Architecture',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/developer/plugin-sdk/architecture/' },
      { text: 'Lifecycle', link: '/developer/plugin-sdk/architecture/lifecycle' },
      { text: 'Runtime Flows', link: '/developer/plugin-sdk/architecture/runtime-flows' },
      { text: 'Config Resolution', link: '/developer/plugin-sdk/architecture/config-resolution' },
      { text: 'Infrastructure', link: '/developer/plugin-sdk/architecture/infrastructure' },
      { text: 'Internals', link: '/developer/plugin-sdk/architecture/internals' },
    ],
  },
  {
    text: 'Guide',
    collapsed: false,
    items: [
      { text: 'Plugin Class', link: '/developer/plugin-sdk/guide/plugin-class' },
      { text: 'Manifest', link: '/developer/plugin-sdk/guide/manifest' },
      { text: 'Event Handlers', link: '/developer/plugin-sdk/guide/event-handlers' },
      { text: 'Plugin Context', link: '/developer/plugin-sdk/guide/plugin-context' },
      { text: 'Config Schema', link: '/developer/plugin-sdk/guide/config-schema' },
      { text: 'i18n', link: '/developer/plugin-sdk/guide/i18n' },
      { text: 'Plugin Icon', link: '/developer/plugin-sdk/guide/plugin-icon' },
    ],
  },
  {
    text: 'Providers',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/developer/plugin-sdk/providers/' },
      { text: 'Availability', link: '/developer/plugin-sdk/providers/availability' },
      { text: 'Health', link: '/developer/plugin-sdk/providers/health' },
    ],
  },
  {
    text: 'Reference',
    collapsed: false,
    items: [
      { text: 'Overview', link: '/developer/plugin-sdk/reference/' },
      { text: 'Enums', link: '/developer/plugin-sdk/reference/enums' },
      { text: 'Decorators', link: '/developer/plugin-sdk/reference/decorators' },
      { text: 'Plugin & Manifest', link: '/developer/plugin-sdk/reference/plugin' },
      { text: 'Plugin Context', link: '/developer/plugin-sdk/reference/context' },
      { text: 'Events', link: '/developer/plugin-sdk/reference/events' },
      { text: 'Providers', link: '/developer/plugin-sdk/reference/providers' },
      { text: 'Config Schema', link: '/developer/plugin-sdk/reference/config-schema' },
    ],
  },
];

export default withMermaid(
  defineConfig({
    title: 'mpXappointment Docs',
    description: 'Developer and User Documentation for mpXappointment SaaS',
    cleanUrls: true,

    markdown: {
      codeTransformers: [transformerTwoslash()],
      config(md) {
        md.use(groupIconMdPlugin);
        md.use(timeline);
      },
    },

    locales: {
      en: {
        label: 'English',
        lang: 'en',
        themeConfig: {
          sidebar: {
            '/en/': userSidebarEn,
          },
          socialLinks: [{ icon: 'instagram', link: 'https://www.instagram.com/mrpixelneumarkt/' }],
        },
      },
      de: {
        label: 'Deutsch',
        lang: 'de',
        themeConfig: {
          sidebar: {
            '/de/': userSidebarDe,
          },
          socialLinks: [{ icon: 'instagram', link: 'https://www.instagram.com/mrpixelneumarkt/' }],
        },
      },
    },

    appearance: true,

    vue: {
      template: {
        compilerOptions: {
          whitespace: 'preserve',
        },
      },
    },

    head: [
      [
        'link',
        { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/favicon/favicon-96x96.png' },
      ],
      ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon/favicon.svg' }],
      ['link', { rel: 'shortcut icon', href: '/favicon/favicon.ico' }],
      [
        'link',
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicon/apple-touch-icon.png' },
      ],
      ['link', { rel: 'manifest', href: '/favicon/site.webmanifest' }],
      ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
      ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
      [
        'link',
        {
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
          rel: 'stylesheet',
        },
      ],
    ],

    themeConfig: {
      logo: '/favicon/favicon-96x96.png',
      siteTitle: 'mpXappointment',
      search: {
        provider: 'local',
      },
      sidebar: {
        '/developer/plugin-sdk/': pluginSdkSidebar,
        '/developer/': developerSidebar,
      },

      socialLinks: [{ icon: 'github', link: 'https://github.com/mr-pixel-kg/mpXappointment' }],

      outline: { level: [2, 3] },
    },

    vite: {
      define: {
        __GIT_HASH__: JSON.stringify(gitHash),
      },
      plugins: [groupIconVitePlugin()],
      optimizeDeps: {
        include: ['mermaid'],
      },
      ssr: {
        noExternal: [
          '@nolebase/vitepress-plugin-highlight-targeted-heading',
          'vitepress-plugin-nprogress',
          'vitepress-plugin-tree',
          '@lite-tree/vue',
        ],
      },
    },

    mermaid: {},
  }),
);
