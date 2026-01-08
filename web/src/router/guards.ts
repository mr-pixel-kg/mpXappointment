import type { Router } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';

export function setupGuards(router: Router): void {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    if (!authStore.isInitialized) {
      await authStore.initialize();
    }

    if (to.meta.guest && authStore.isAuthenticated) {
      return { name: 'dashboard' };
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return { name: 'login' };
    }
  });
}
