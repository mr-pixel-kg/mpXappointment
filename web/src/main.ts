import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from '@/router';
import { useAuthStore } from '@/stores/auth.store';
import { setupStorageListener } from '@/utils/storage';
import App from '@/App.vue';
import '@/style.css';
console.log(import.meta.env.WEB_VERSION);
console.log(import.meta.env.WEB_API_URL);
console.log(import.meta.env);
async function bootstrap(): Promise<void> {
  const app = createApp(App);

  const pinia = createPinia();
  app.use(pinia);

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
