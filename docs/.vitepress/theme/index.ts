// https://vitepress.dev/guide/custom-theme
import { defineComponent, h } from 'vue';
import type { EnhanceAppContext, Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import TwoslashFloatingVue from '@shikijs/vitepress-twoslash/client';
import { NolebaseHighlightTargetedHeading } from '@nolebase/vitepress-plugin-highlight-targeted-heading/client';
import vitepressNprogress from 'vitepress-plugin-nprogress';
import { LiteTree } from 'vitepress-plugin-tree';
import MermaidZoom from './components/MermaidZoom.vue';
import NavBarTitleLink from './components/NavBarTitleLink.vue';
import NavSwitcher from './components/NavSwitcher.vue';
import NavSwitcherScreen from './components/NavSwitcherScreen.vue';
import RouteClassManager from './components/RouteClassManager.vue';

import '@shikijs/vitepress-twoslash/style.css';
import '@nolebase/vitepress-plugin-highlight-targeted-heading/client/style.css';
import 'vitepress-plugin-nprogress/lib/css/index.css';
import 'vitepress-markdown-timeline/dist/theme/index.css';
import 'virtual:group-icons.css';
import './style.css';

const Layout = defineComponent({
  name: 'CustomLayout',
  setup() {
    return () =>
      h(DefaultTheme.Layout, null, {
        'layout-top': () => [h(NolebaseHighlightTargetedHeading), h(RouteClassManager)],
        'layout-bottom': () => h(MermaidZoom),
        'nav-bar-title-after': () => h(NavBarTitleLink),
        'nav-bar-content-before': () => h(NavSwitcher),
        'nav-screen-content-before': () => h(NavSwitcherScreen),
      });
  },
});

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp(ctx: EnhanceAppContext) {
    ctx.app.use(TwoslashFloatingVue);
    ctx.app.component('LiteTree', LiteTree);
    vitepressNprogress(ctx);
  },
} satisfies Theme;
