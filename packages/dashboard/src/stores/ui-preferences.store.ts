import { ref } from 'vue';
import { defineStore } from 'pinia';

export const useUiPreferencesStore = defineStore(
  'uiPreferences',
  () => {
    const preferences = ref<Record<string, unknown>>({});

    function get<T>(key: string, defaultValue: T): T {
      return (preferences.value[key] as T) ?? defaultValue;
    }

    function set<T>(key: string, value: T) {
      preferences.value[key] = value;
    }

    function remove(key: string) {
      delete preferences.value[key];
    }

    return { preferences, get, set, remove };
  },
  {
    persist: {
      key: 'ui-preferences',
      pick: ['preferences'],
      afterHydrate(ctx) {
        const prefs = ctx.store.preferences;
        if (!prefs || typeof prefs !== 'object' || Array.isArray(prefs)) {
          ctx.store.preferences = {};
          localStorage.removeItem('ui-preferences');
        }
      },
    },
  },
);
