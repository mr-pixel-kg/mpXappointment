import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';

export function usePermissions() {
  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();
  const { currentUserRole, isOwner, isAdmin, currentOrganization } = storeToRefs(organizationStore);

  const isGlobalAdmin = computed(() => authStore.user?.role === 'admin');

  const canUpdateOrganization = computed(
    () => isOwner.value || isAdmin.value || isGlobalAdmin.value,
  );

  const canDeleteOrganization = computed(() => isOwner.value || isGlobalAdmin.value);

  const canManageMembers = computed(() => isOwner.value || isAdmin.value || isGlobalAdmin.value);

  const canManageInvitations = computed(
    () => isOwner.value || isAdmin.value || isGlobalAdmin.value,
  );

  const canShareInvitations = computed(() => isOwner.value || isAdmin.value || isGlobalAdmin.value);

  const canManagePlugins = computed(() => isOwner.value || isAdmin.value || isGlobalAdmin.value);

  const canBulkImport = computed(() => isOwner.value || isGlobalAdmin.value);

  const canBulkExport = computed(() => isOwner.value || isAdmin.value || isGlobalAdmin.value);

  const apiKeysEnabled = computed(() => currentOrganization.value?.apiKeysEnabled ?? false);

  const canManageApiKeys = computed(
    () => (isOwner.value || isAdmin.value || isGlobalAdmin.value) && apiKeysEnabled.value,
  );

  return {
    currentUserRole,
    isOwner,
    isAdmin,
    isGlobalAdmin,
    canUpdateOrganization,
    canDeleteOrganization,
    canManageMembers,
    canManageInvitations,
    canShareInvitations,
    canManagePlugins,
    canBulkImport,
    canBulkExport,
    apiKeysEnabled,
    canManageApiKeys,
  };
}
