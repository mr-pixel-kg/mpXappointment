import { createApp } from 'vue';
import { createPinia } from 'pinia';
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate';
import router from '@/router';
import { useAuthStore } from '@/stores/auth.store';
import { setupStorageListener } from '@/utils/storage';
import { i18n, initializeI18n } from '@/i18n';
import App from '@/App.vue';
import '@/style.css';

function bootstrap(): void {
  const app = createApp(App);

  const pinia = createPinia();
  pinia.use(piniaPluginPersistedstate);
  app.use(pinia);

  initializeI18n();
  app.use(i18n);

  const authStore = useAuthStore();

  setupStorageListener((accessToken) => {
    authStore.handleExternalTokenChange(accessToken);
  });

  app.use(router);

  app.mount('#app');
}

try {
  bootstrap();
} catch (error) {
  console.error('Failed to bootstrap application:', error);
}
