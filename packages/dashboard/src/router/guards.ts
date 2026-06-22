import type { Router } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useOrganizationStore } from '@/stores/organization.store';

export function setupGuards(router: Router): void {
  router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    if (!authStore.isInitialized) {
      await authStore.initialize();
    }

    if (to.meta.guest && authStore.isAuthenticated) {
      return { name: 'home' };
    }

    if (to.meta.requiresAuth && !authStore.isAuthenticated) {
      return { name: 'login' };
    }

    if (to.meta.requiresAdmin && authStore.user?.role !== 'admin') {
      return { name: 'home' };
    }

    if (to.meta.requiresAuth && authStore.isAuthenticated) {
      const organizationStore = useOrganizationStore();

      if (!organizationStore.isInitialized) {
        await organizationStore.initialize();
      }

      const hasOrganizations = organizationStore.organizations.length > 0;
      const persistedOrgSlug = organizationStore.lastSelectedOrgId
        ? organizationStore.getSlugFromId(organizationStore.lastSelectedOrgId)
        : null;
      const fallbackOrgSlug = persistedOrgSlug ?? organizationStore.organizations[0]?.slug ?? null;

      if ((to.name === 'home' || to.name === 'dashboard-empty') && hasOrganizations) {
        return { name: 'organization-dashboard', params: { orgSlug: fallbackOrgSlug } };
      }

      if (!hasOrganizations && to.params.orgSlug) {
        return { name: 'dashboard-empty' };
      }

      if (to.params.orgSlug) {
        const success = await organizationStore.setCurrentBySlug(to.params.orgSlug as string);
        if (!success) {
          return { name: 'not-found' };
        }
      }
    }
  });
}
