import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useAdminBreadcrumbStore = defineStore('adminBreadcrumb', () => {
  const labels = ref<Record<string, string>>({});

  function setLabel(paramValue: string, label: string) {
    labels.value[paramValue] = label;
  }

  function getLabel(paramValue: string): string | undefined {
    return labels.value[paramValue];
  }

  function clear() {
    labels.value = {};
  }

  return { labels, setLabel, getLabel, clear };
});
