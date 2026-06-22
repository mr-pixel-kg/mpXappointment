import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { organizationsApi } from '@/api/organizations.api';
import router from '@/router';
import { useAuthStore } from './auth.store';
import { useCalendarStore } from './calendar.store';
import { useFormStore } from './form.store';
import type {
  MemberOrganizationResponseDto,
  OrganizationResponseDto,
  OrganizationRole,
} from '@/types';

export const useOrganizationStore = defineStore(
  'organization',
  () => {
    const organizations = ref<MemberOrganizationResponseDto[]>([]);
    const currentOrganization = ref<OrganizationResponseDto | null>(null);
    const currentMembership = ref<{ role: OrganizationRole } | null>(null);
    const lastSelectedOrgId = ref<string | null>(null);
    const isInitialized = ref(false);
    const isLoading = ref(false);

    const currentOrganizationId = computed(() => currentOrganization.value?.id ?? null);
    const currentOrganizationSlug = computed(() => currentOrganization.value?.slug ?? null);
    const currentUserRole = computed(() => currentMembership.value?.role ?? null);
    const isOwner = computed(() => currentMembership.value?.role === 'owner');
    const isAdmin = computed(() =>
      ['owner', 'admin'].includes(currentMembership.value?.role ?? ''),
    );

    const slugToIdMap = computed(() => {
      const map = new Map<string, string>();
      organizations.value.forEach((org) => map.set(org.slug, org.id));
      return map;
    });

    const idToSlugMap = computed(() => {
      const map = new Map<string, string>();
      organizations.value.forEach((org) => map.set(org.id, org.slug));
      return map;
    });

    function getIdFromSlug(slug: string): string | null {
      return slugToIdMap.value.get(slug) ?? null;
    }

    function getSlugFromId(id: string): string | null {
      return idToSlugMap.value.get(id) ?? null;
    }

    async function initialize(): Promise<void> {
      if (isInitialized.value) return;

      const authStore = useAuthStore();
      if (!authStore.isAuthenticated) return;

      isLoading.value = true;
      try {
        const response = await organizationsApi.findMyOrganizations({ limit: 100 });
        organizations.value = response.items;
      } catch (error) {
        console.error('Failed to initialize organizations:', error);
        organizations.value = [];
      } finally {
        isLoading.value = false;
        isInitialized.value = true;
      }
    }

    async function setCurrentBySlug(slug: string): Promise<boolean> {
      const id = getIdFromSlug(slug);
      if (!id) {
        await initialize();
        const retryId = getIdFromSlug(slug);
        if (!retryId) return false;
        return setCurrentById(retryId);
      }
      return setCurrentById(id);
    }

    async function setCurrentById(id: string): Promise<boolean> {
      if (currentOrganization.value?.id === id) return true;

      isLoading.value = true;
      try {
        currentOrganization.value = await organizationsApi.findOne(id);
        const membership = organizations.value.find((o) => o.id === id);
        currentMembership.value = membership ? { role: membership.role } : null;
        lastSelectedOrgId.value = id;
        return true;
      } catch {
        return false;
      } finally {
        isLoading.value = false;
      }
    }

    async function switchOrganization(orgId: string): Promise<boolean> {
      const org = organizations.value.find((o) => o.id === orgId);
      if (!org) return false;

      const calendarStore = useCalendarStore();
      const formStore = useFormStore();
      calendarStore.clearCurrent();
      formStore.clearCurrent();

      const success = await setCurrentById(orgId);
      if (!success) return false;

      const currentRoute = router.currentRoute.value;
      const currentRouteOrgSlug = currentRoute.params.orgSlug as string | undefined;

      if (currentRouteOrgSlug && currentRouteOrgSlug !== org.slug) {
        const hasCalendarSlug = !!currentRoute.params.calendarSlug;
        const hasFormSlug = !!currentRoute.params.formSlug;

        if (hasCalendarSlug) {
          void router.replace({
            name: 'organization-calendars',
            params: { orgSlug: org.slug },
          });
        } else if (hasFormSlug) {
          void router.replace({
            name: 'organization-forms',
            params: { orgSlug: org.slug },
          });
        } else {
          void router.replace({
            name: currentRoute.name ?? undefined,
            params: { ...currentRoute.params, orgSlug: org.slug },
          });
        }
      }

      return true;
    }

    async function refreshOrganizations(): Promise<void> {
      const response = await organizationsApi.findMyOrganizations({ limit: 100 });
      organizations.value = response.items;
      if (currentOrganization.value) {
        const membership = organizations.value.find((o) => o.id === currentOrganization.value?.id);
        currentMembership.value = membership ? { role: membership.role } : null;
      }
    }

    function updateCurrentOrganization(data: Partial<OrganizationResponseDto>): void {
      if (currentOrganization.value) {
        const oldSlug = currentOrganization.value.slug;
        currentOrganization.value = { ...currentOrganization.value, ...data };

        const existing = organizations.value.find((o) => o.id === currentOrganization.value?.id);
        if (existing) {
          existing.name = data.name ?? existing.name;
          existing.slug = data.slug ?? existing.slug;
          existing.logo = data.logo !== undefined ? data.logo : existing.logo;
        }

        if (data.slug && data.slug !== oldSlug) {
          const currentRoute = router.currentRoute.value;
          if (currentRoute.params.orgSlug) {
            void router.replace({
              name: currentRoute.name ?? undefined,
              params: {
                ...currentRoute.params,
                orgSlug: data.slug,
              },
            });
          }
        }
      }
    }

    function clearCurrent(): void {
      currentOrganization.value = null;
      currentMembership.value = null;
    }

    function reset(): void {
      organizations.value = [];
      currentOrganization.value = null;
      currentMembership.value = null;
      lastSelectedOrgId.value = null;
      isInitialized.value = false;
    }

    return {
      organizations,
      currentOrganization,
      currentMembership,
      lastSelectedOrgId,
      isInitialized,
      isLoading,

      currentOrganizationId,
      currentOrganizationSlug,
      currentUserRole,
      isOwner,
      isAdmin,

      getIdFromSlug,
      getSlugFromId,

      initialize,
      setCurrentBySlug,
      setCurrentById,
      switchOrganization,
      refreshOrganizations,
      updateCurrentOrganization,
      clearCurrent,
      reset,
    };
  },
  {
    persist: {
      key: 'organization',
      pick: ['lastSelectedOrgId'],
    },
  },
);
