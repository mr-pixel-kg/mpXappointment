import { useColorMode } from '@vueuse/core';
import type { Theme } from '@/types';

export function useTheme() {
  const colorMode = useColorMode({
    storageKey: 'app-theme',
  });

  function applyTheme(theme: Theme): void {
    colorMode.value = theme === 'system' ? 'auto' : theme;
  }

  return { colorMode, applyTheme };
}
