import { ref } from 'vue';
import { defineStore } from 'pinia';

export const useUiPreferencesStore = defineStore(
  'uiPreferences',
  () => {
    const pageSizes = ref<Record<string, number>>({});
    const collapsedGroups = ref<Record<string, boolean>>({});

    function getPageSize(viewKey: string, defaultSize: number): number {
      return pageSizes.value[viewKey] ?? defaultSize;
    }

    function setPageSize(viewKey: string, size: number) {
      pageSizes.value[viewKey] = size;
    }

    function isGroupCollapsed(groupKey: string): boolean {
      return collapsedGroups.value[groupKey] ?? false;
    }

    function toggleGroup(groupKey: string, open: boolean) {
      collapsedGroups.value[groupKey] = !open;
    }

    return {
      pageSizes,
      collapsedGroups,
      getPageSize,
      setPageSize,
      isGroupCollapsed,
      toggleGroup,
    };
  },
  {
    persist: {
      key: 'ui-preferences',
      pick: ['pageSizes', 'collapsedGroups'],
    },
  },
);
