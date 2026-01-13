import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { organizationsApi } from '@/api/organizations.api';
import router from '@/router';
import type {
  MemberOrganizationResponseDto,
  OrganizationResponseDto,
  OrganizationRole,
} from '@/types';

export const useOrganizationStore = defineStore('organization', () => {
  const organizations = ref<MemberOrganizationResponseDto[]>([]);
  const currentOrganization = ref<OrganizationResponseDto | null>(null);
  const currentMembership = ref<{ role: OrganizationRole } | null>(null);
  const isInitialized = ref(false);
  const isLoading = ref(false);

  const currentOrganizationId = computed(() => currentOrganization.value?.id ?? null);
  const currentOrganizationSlug = computed(() => currentOrganization.value?.slug ?? null);
  const currentUserRole = computed(() => currentMembership.value?.role ?? null);
  const isOwner = computed(() => currentMembership.value?.role === 'owner');
  const isAdmin = computed(() => ['owner', 'admin'].includes(currentMembership.value?.role ?? ''));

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

    isLoading.value = true;
    try {
      const response = await organizationsApi.findAll({ limit: 100 });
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

    const success = await setCurrentById(orgId);
    if (!success) return false;

    const currentRoute = router.currentRoute.value;
    const currentRouteOrgSlug = currentRoute.params.orgSlug as string | undefined;
    if (currentRouteOrgSlug && currentRouteOrgSlug !== org.slug) {
      void router.replace({
        name: currentRoute.name ?? undefined,
        params: {
          ...currentRoute.params,
          orgSlug: org.slug,
        },
      });
    }

    return true;
  }

  async function refreshOrganizations(): Promise<void> {
    const response = await organizationsApi.findAll({ limit: 100 });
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

      const index = organizations.value.findIndex((o) => o.id === currentOrganization.value?.id);
      if (index !== -1) {
        const existing = organizations.value[index];
        organizations.value[index] = {
          ...existing,
          name: data.name ?? existing.name,
          slug: data.slug ?? existing.slug,
          logo: data.logo !== undefined ? data.logo : existing.logo,
        };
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
    isInitialized.value = false;
  }

  return {
    organizations,
    currentOrganization,
    currentMembership,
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
});
