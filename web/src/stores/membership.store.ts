import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";

import { useOrganizationStore } from "./organization.store";
import { useAuthStore } from "./auth.store";

import MembershipService, { Membership } from "@/services/membership.service";

export const useMembershipStore = defineStore("membership", () => {
  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();

  const memberships = ref<Membership[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function loadMemberships(orgId: string) {
    loading.value = true;
    error.value = null;
    try {
      const response = await MembershipService.list(orgId);
      memberships.value = response.data;
    } catch (e: any) {
      error.value = e.message || "Failed to load memberships";
      memberships.value = [];
    } finally {
      loading.value = false;
    }
  }

  const currentMembership = computed(() => {
    if (!authStore.user || !authStore.user.id) return null;
    return (
      memberships.value.find((m) => m.user?.id === authStore?.user?.id) || null
    );
  });

  watch(
    () => organizationStore.currentOrgId,
    (newOrgId) => {
      if (newOrgId) {
        loadMemberships(newOrgId);
      } else {
        memberships.value = [];
      }
    },
    { immediate: true },
  );

  return {
    memberships,
    loading,
    error,
    loadMemberships,
    currentMembership,
  };
});
