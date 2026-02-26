import { computed } from 'vue';
import { useRoute } from 'vitepress';

export interface NavLink {
  text: string;
  link: string;
  activeMatch?: string;
}

export interface NavDropdown {
  text: string;
  activeMatch?: string;
  items: NavLink[];
}

export type NavItem = NavLink | NavDropdown;

export interface LocaleLink {
  label: string;
  link: string;
  isActive: boolean;
}

export function isDropdown(item: NavItem): item is NavDropdown {
  return 'items' in item;
}

const userNav: NavItem[] = [];

const devNav: NavItem[] = [
  { text: 'Overview', link: '/developer/' },
  {
    text: 'Plugin SDK',
    activeMatch: '/developer/plugin-sdk/',
    items: [
      { text: 'Quick Start', link: '/developer/plugin-sdk/quick-start' },
      { text: 'Architecture', link: '/developer/plugin-sdk/architecture/' },
      { text: 'Guide', link: '/developer/plugin-sdk/guide/plugin-class' },
      { text: 'Providers', link: '/developer/plugin-sdk/providers/' },
      { text: 'Reference', link: '/developer/plugin-sdk/reference/' },
    ],
  },
];

const locales = [
  { label: 'English', prefix: '/en/' },
  { label: 'Deutsch', prefix: '/de/' },
];

export function useNavigation() {
  const route = useRoute();

  const isDev = computed(() => route.path.startsWith('/developer'));
  const currentNav = computed(() => (isDev.value ? devNav : userNav));

  const localeLinks = computed<LocaleLink[]>(() => {
    if (isDev.value) return [];

    return locales.map((locale) => {
      const currentPrefix = locales.find((l) => route.path.startsWith(l.prefix))?.prefix;
      const relativePath = currentPrefix ? route.path.slice(currentPrefix.length) : '';
      return {
        label: locale.label,
        link: locale.prefix + relativePath,
        isActive: route.path.startsWith(locale.prefix),
      };
    });
  });

  function isActive(item: NavItem): boolean {
    if ('activeMatch' in item && item.activeMatch) {
      return new RegExp(item.activeMatch).test(route.path);
    }
    if ('link' in item) {
      return route.path === item.link || route.path === item.link.replace(/\/$/, '/index.html');
    }
    return false;
  }

  return { currentNav, isDev, isActive, localeLinks };
}
