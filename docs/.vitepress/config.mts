import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

export default withMermaid(defineConfig({
  title: 'mpXappointment Docs',
  description: 'Developer and User Documentation for mpXappointment SaaS',

  appearance: {
    initialValue: 'light',
  },

  head: [
    ['link', { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/favicon/favicon-96x96.png' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon/favicon.svg' }],
    ['link', { rel: 'shortcut icon', href: '/favicon/favicon.ico' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/favicon/apple-touch-icon.png' }],
    ['link', { rel: 'manifest', href: '/favicon/site.webmanifest' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap', rel: 'stylesheet' }],
  ],

  themeConfig: {
    logo: '/favicon/favicon-96x96.png',
    siteTitle: 'mpXappointment',

    nav: [
      { text: 'Home', link: '/' },
      { text: 'Plugin SDK', link: '/plugin-sdk/' },
    ],

    sidebar: {
      '/plugin-sdk/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Overview', link: '/plugin-sdk/' },
            { text: 'Quick Start', link: '/plugin-sdk/quick-start' },
          ],
        },
        {
          text: 'Architecture',
          collapsed: false,
          items: [
            { text: 'Overview', link: '/plugin-sdk/architecture/' },
            { text: 'Lifecycle', link: '/plugin-sdk/architecture/lifecycle' },
            { text: 'Runtime Flows', link: '/plugin-sdk/architecture/runtime-flows' },
            { text: 'Config Resolution', link: '/plugin-sdk/architecture/config-resolution' },
            { text: 'Infrastructure', link: '/plugin-sdk/architecture/infrastructure' },
            { text: 'Internals', link: '/plugin-sdk/architecture/internals' },
          ],
        },
        {
          text: 'Guide',
          collapsed: false,
          items: [
            { text: 'Plugin Class', link: '/plugin-sdk/guide/plugin-class' },
            { text: 'Manifest', link: '/plugin-sdk/guide/manifest' },
            { text: 'Event Handlers', link: '/plugin-sdk/guide/event-handlers' },
            { text: 'Plugin Context', link: '/plugin-sdk/guide/plugin-context' },
            { text: 'Config Schema', link: '/plugin-sdk/guide/config-schema' },
            { text: 'i18n', link: '/plugin-sdk/guide/i18n' },
            { text: 'Plugin Icon', link: '/plugin-sdk/guide/plugin-icon' },
          ],
        },
        {
          text: 'Providers',
          collapsed: false,
          items: [
            { text: 'Overview', link: '/plugin-sdk/providers/' },
            { text: 'Availability', link: '/plugin-sdk/providers/availability' },
            { text: 'Health', link: '/plugin-sdk/providers/health' },
          ],
        },
        {
          text: 'Reference',
          items: [
            { text: 'API Reference', link: '/plugin-sdk/reference' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/mr-pixel-kg/mpXappointment' },
    ],

    outline: { level: [2, 3] },
  },

  vite: {
    optimizeDeps: {
      include: ['mermaid'],
    },
  },

  mermaid: {},
}))
