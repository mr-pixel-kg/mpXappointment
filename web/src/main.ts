import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from '@/router';
import { useAuthStore } from '@/stores/auth.store';
import { setupStorageListener } from '@/utils/storage';
import { i18n, initializeI18n } from '@/i18n';
import App from '@/App.vue';
import '@/style.css';

async function bootstrap(): Promise<void> {
  const app = createApp(App);

  const pinia = createPinia();
  app.use(pinia);

  await initializeI18n();
  app.use(i18n);

  const authStore = useAuthStore();
  await authStore.initialize();

  setupStorageListener(() => {
    authStore.clearAuthState();
  });

  app.use(router);

  app.mount('#app');
}

bootstrap().catch((error) => {
  console.error('Failed to bootstrap application:', error);
});
