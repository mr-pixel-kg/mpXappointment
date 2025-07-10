import { defineStore } from "pinia";
import { ref, watch } from "vue";
import { useRouter, useRoute } from "vue-router";

import OrganizationService, {
  Organization,
} from "@/services/organization.service";

export const useOrganizationStore = defineStore(
  "organization",
  () => {
    const router = useRouter();
    const route = useRoute();

    const currentOrgId = ref<string | null>(null);
    const currentOrganization = ref<Organization | null>(null);
    const organizations = ref<Organization[]>([]);
    const loading = ref(false);
    const error = ref<string | null>(null);

    async function loadOrganizations() {
      loading.value = true;
      error.value = null;
      try {
        const response = await OrganizationService.list();
        organizations.value = response.data;

        if (currentOrgId.value) {
          const org = organizations.value.find(
            (o) => o.id === currentOrgId.value,
          );
          if (org) {
            currentOrganization.value = org;
          } else {
            currentOrgId.value = null;
            currentOrganization.value = null;
          }
        } else if (organizations.value.length) {
          currentOrgId.value = organizations.value[0].id;
          currentOrganization.value = organizations.value[0];
        }
      } catch (e: any) {
        error.value = e.message || "Failed to load organizations";
        organizations.value = [];
        currentOrgId.value = null;
        currentOrganization.value = null;
      } finally {
        loading.value = false;
      }
    }

    async function loadOrganization(id: string) {
      try {
        currentOrganization.value = await OrganizationService.getById(id);
        currentOrgId.value = id;
      } catch (e: any) {
        error.value = e.message || "Failed to load organization";
        currentOrganization.value = null;
      }
    }

    async function switchOrganization(orgId: string) {
      if (!orgId || orgId === currentOrgId.value) return;

      const isOnOrgRoute = route.matched.some(
        (record) => record.name === "Organization" || record.name === "Members",
      );

      if (isOnOrgRoute && route.params.orgId !== orgId) {
        await router.replace({
          name: route.name!,
          params: { ...route.params, orgId },
        });
      } else if (!isOnOrgRoute) {
        await router.push({ name: "Members", params: { orgId } });
      }
    }
    watch(
      () => route.params.orgId,
      async (newOrgId) => {
        if (newOrgId && newOrgId !== currentOrgId.value) {
          await loadOrganization(newOrgId as string);
        }
      },
      { immediate: false },
    );
    watch(currentOrgId, async (id) => {
      if (id) {
        const org = organizations.value.find((o) => o.id === id);
        if (org) {
          currentOrganization.value = org;
        } else {
          await loadOrganization(id);
        }
      } else {
        currentOrganization.value = null;
      }
    });

    return {
      currentOrgId,
      currentOrganization,
      organizations,
      loading,
      error,
      loadOrganizations,
      switchOrganization,
    };
  },
  {
    persist: { pick: ["currentOrgId"] },
  },
);
