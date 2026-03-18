import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useClipboard, useDebounceFn } from '@vueuse/core';
import { organizationsApi } from '@/api/organizations.api';
import { membershipApi } from '@/api/memberships.api';
import { organizationPluginsApi } from '@/api/plugins.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  UpdateOrganizationDto,
  MemberResponseDto,
  InvitationResponseDto,
  CreateInvitationDto,
  OrganizationRole,
  PaginationMeta,
  MembershipQueryDto,
  InvitationQueryDto,
  PluginListItemDto,
} from '@/types';

export function useOrganizationSettings() {
  const router = useRouter();
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();
  const uiStore = useUiPreferencesStore();

  const { currentOrganization, currentOrganizationId, isOwner, isAdmin, currentUserRole } =
    storeToRefs(organizationStore);

  const members = ref<MemberResponseDto[]>([]);
  const membersMeta = ref<PaginationMeta | null>(null);
  const membersQuery = ref<MembershipQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:org-members', 10),
    search: uiStore.get<string>('search:org-members', ''),
  });
  const membersSearchInput = ref(uiStore.get<string>('search:org-members', ''));

  const invitations = ref<InvitationResponseDto[]>([]);
  const invitationsMeta = ref<PaginationMeta | null>(null);
  const invitationsQuery = ref<InvitationQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:org-invitations', 10),
    search: uiStore.get<string>('search:org-invitations', ''),
  });
  const invitationsSearchInput = ref(uiStore.get<string>('search:org-invitations', ''));

  const registryPlugins = ref<PluginListItemDto[]>([]);
  const pluginsLoading = ref(false);

  const updateLoading = ref(false);
  const logoLoading = ref(false);
  const membersLoading = ref(false);
  const invitationsLoading = ref(false);
  const deleteLoading = ref(false);

  const currentUserId = computed(() => authStore.user?.id ?? null);

  const organizationInitials = computed(() => {
    return currentOrganization.value?.name?.[0]?.toUpperCase() ?? 'O';
  });

  const generalCurrentValues = computed(() => ({
    name: currentOrganization.value?.name ?? '',
    slug: currentOrganization.value?.slug ?? '',
  }));

  const debouncedMembersSearch = useDebounceFn((value: string) => {
    membersQuery.value = {
      ...membersQuery.value,
      search: value,
      page: 1,
    };
    void fetchMembers();
  }, 300);

  const debouncedInvitationsSearch = useDebounceFn((value: string) => {
    invitationsQuery.value = {
      ...invitationsQuery.value,
      search: value,
      page: 1,
    };
    void fetchInvitations();
  }, 300);

  watch(membersSearchInput, (value) => {
    uiStore.set('search:org-members', value);
    debouncedMembersSearch(value);
  });

  watch(invitationsSearchInput, (value) => {
    uiStore.set('search:org-invitations', value);
    debouncedInvitationsSearch(value);
  });

  watch(currentOrganizationId, (newOrgId, oldOrgId) => {
    if (newOrgId && newOrgId !== oldOrgId) {
      membersQuery.value = {
        page: 1,
        limit: uiStore.get<number>('pageSize:org-members', 10),
        search: '',
      };
      membersSearchInput.value = '';
      members.value = [];
      membersMeta.value = null;

      invitationsQuery.value = {
        page: 1,
        limit: uiStore.get<number>('pageSize:org-invitations', 10),
        search: '',
      };
      invitationsSearchInput.value = '';
      invitations.value = [];
      invitationsMeta.value = null;

      registryPlugins.value = [];
    }
  });

  function setMembersPage(page: number) {
    membersQuery.value = { ...membersQuery.value, page };
    void fetchMembers();
  }

  function setMembersPageSize(limit: number) {
    uiStore.set('pageSize:org-members', limit);
    membersQuery.value = { ...membersQuery.value, limit, page: 1 };
    void fetchMembers();
  }

  function setInvitationsPage(page: number) {
    invitationsQuery.value = { ...invitationsQuery.value, page };
    void fetchInvitations();
  }

  function setInvitationsPageSize(limit: number) {
    uiStore.set('pageSize:org-invitations', limit);
    invitationsQuery.value = { ...invitationsQuery.value, limit, page: 1 };
    void fetchInvitations();
  }

  async function handleGeneralUpdate(data: UpdateOrganizationDto) {
    if (!currentOrganizationId.value) return;

    updateLoading.value = true;
    try {
      const updated = await organizationsApi.update(currentOrganizationId.value, data);
      organizationStore.updateCurrentOrganization(updated);

      if (data.slug) {
        await organizationStore.refreshOrganizations();
      }

      toast.success(t('organizations.settings.messages.updated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.updateError')));
    } finally {
      updateLoading.value = false;
    }
  }

  async function handleLogoUpload(file: File) {
    if (!currentOrganizationId.value) return;

    logoLoading.value = true;
    try {
      const updated = await organizationsApi.uploadLogo(currentOrganizationId.value, file);
      organizationStore.updateCurrentOrganization(updated);
      toast.success(t('organizations.settings.messages.logoUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.logoUpdateError')));
    } finally {
      logoLoading.value = false;
    }
  }

  async function handleLogoDelete() {
    if (!currentOrganizationId.value) return;

    logoLoading.value = true;
    try {
      const updated = await organizationsApi.deleteLogo(currentOrganizationId.value);
      organizationStore.updateCurrentOrganization(updated);
      toast.success(t('organizations.settings.messages.logoRemoved'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.logoRemoveError')));
    } finally {
      logoLoading.value = false;
    }
  }

  async function fetchMembers() {
    if (!currentOrganizationId.value) return;

    membersLoading.value = true;
    try {
      const response = await organizationsApi.listMembers(
        currentOrganizationId.value,
        membersQuery.value,
      );
      members.value = response.items;
      membersMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.membersLoadError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleUpdateMemberRole(memberId: string, role: OrganizationRole) {
    if (!currentOrganizationId.value) return;

    membersLoading.value = true;
    try {
      await organizationsApi.updateMemberRole(currentOrganizationId.value, memberId, { role });
      await void fetchMembers();
      toast.success(t('organizations.settings.messages.roleUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.roleUpdateError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!currentOrganizationId.value) return;

    membersLoading.value = true;
    try {
      await organizationsApi.removeMember(currentOrganizationId.value, memberId);
      await void fetchMembers();
      toast.success(t('organizations.settings.messages.memberRemoved'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.memberRemoveError')),
      );
    } finally {
      membersLoading.value = false;
    }
  }

  async function fetchInvitations() {
    if (!currentOrganizationId.value) return;

    invitationsLoading.value = true;
    try {
      const response = await organizationsApi.listInvitations(
        currentOrganizationId.value,
        invitationsQuery.value,
      );
      invitations.value = response.items;
      invitationsMeta.value = response.meta;
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.invitationsLoadError')),
      );
    } finally {
      invitationsLoading.value = false;
    }
  }

  async function handleCreateInvitation(data: CreateInvitationDto): Promise<boolean> {
    if (!currentOrganizationId.value) return false;

    invitationsLoading.value = true;
    try {
      await organizationsApi.createInvitation(currentOrganizationId.value, data);
      await void fetchInvitations();
      toast.success(t('organizations.settings.messages.invitationCreated'));
      return true;
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.invitationCreateError')),
      );
      return false;
    } finally {
      invitationsLoading.value = false;
    }
  }

  async function handleBulkCreateInvitation(
    emails: string[],
    role: OrganizationRole,
  ): Promise<{ success: number; failed: number }> {
    if (!currentOrganizationId.value) return { success: 0, failed: 0 };

    invitationsLoading.value = true;
    try {
      const results = await Promise.allSettled(
        emails.map((email) =>
          organizationsApi.createInvitation(currentOrganizationId.value!, { email, role }),
        ),
      );

      const success = results.filter((r) => r.status === 'fulfilled').length;
      const failed = results.filter((r) => r.status === 'rejected').length;

      await fetchInvitations();

      if (failed === 0) {
        toast.success(
          t('organizations.settings.messages.bulkInvitationCreated', { count: success }),
        );
      } else if (success === 0) {
        toast.error(t('organizations.settings.messages.bulkInvitationFailed', { count: failed }));
      } else {
        toast.warning(
          t('organizations.settings.messages.bulkInvitationPartial', { success, failed }),
        );
      }

      return { success, failed };
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.invitationCreateError')),
      );
      return { success: 0, failed: emails.length };
    } finally {
      invitationsLoading.value = false;
    }
  }

  async function handleRevokeInvitation(invitationId: string) {
    if (!currentOrganizationId.value) return;

    invitationsLoading.value = true;
    try {
      await organizationsApi.revokeInvitation(currentOrganizationId.value, invitationId);
      await void fetchInvitations();
      toast.success(t('organizations.settings.messages.invitationRevoked'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.invitationRevokeError')),
      );
    } finally {
      invitationsLoading.value = false;
    }
  }

  const { copy } = useClipboard();

  async function handleCopyInvitationCode(invitationId: string) {
    if (!currentOrganizationId.value) return;

    try {
      const { code } = await organizationsApi.getInvitationCode(
        currentOrganizationId.value,
        invitationId,
      );
      await copy(code);
      toast.success(t('organizations.settings.messages.codeCopied'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.copyError')));
    }
  }

  async function handleCopyInvitationLink(invitationId: string) {
    if (!currentOrganizationId.value) return;

    try {
      const { link } = await organizationsApi.getInvitationLink(
        currentOrganizationId.value,
        invitationId,
      );
      await copy(link);
      toast.success(t('organizations.settings.messages.linkCopied'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.copyError')));
    }
  }

  async function handleTransferOwnership(memberId: string) {
    if (!currentOrganizationId.value) return;

    membersLoading.value = true;
    try {
      await membershipApi.transferOwnership(currentOrganizationId.value, memberId);
      await organizationStore.refreshOrganizations();
      await fetchMembers();
      toast.success(t('organizations.settings.messages.ownershipTransferred'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.ownershipTransferError')),
      );
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleDeleteOrganization() {
    if (!currentOrganizationId.value) return;

    deleteLoading.value = true;
    try {
      await organizationsApi.delete(currentOrganizationId.value);
      toast.success(t('organizations.settings.messages.deleted'));
      organizationStore.clearCurrent();
      await organizationStore.refreshOrganizations();
      await router.push('/');
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.deleteError')));
    } finally {
      deleteLoading.value = false;
    }
  }

  async function fetchRegistryPlugins() {
    if (!currentOrganizationId.value) return;

    pluginsLoading.value = true;
    try {
      registryPlugins.value = await organizationPluginsApi.getAll(currentOrganizationId.value);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('organizations.settings.messages.pluginsLoadError')));
    } finally {
      pluginsLoading.value = false;
    }
  }

  async function handleInstallPlugin(pluginId: string) {
    if (!currentOrganizationId.value) return;

    pluginsLoading.value = true;
    try {
      await organizationPluginsApi.install(currentOrganizationId.value, pluginId);
      await fetchRegistryPlugins();
      toast.success(t('organizations.settings.messages.pluginInstalled'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.pluginInstallError')),
      );
    } finally {
      pluginsLoading.value = false;
    }
  }

  async function handleUninstallPlugin(pluginId: string) {
    if (!currentOrganizationId.value) return;

    pluginsLoading.value = true;
    try {
      await organizationPluginsApi.uninstall(currentOrganizationId.value, pluginId);
      await fetchRegistryPlugins();
      toast.success(t('organizations.settings.messages.pluginUninstalled'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.pluginUninstallError')),
      );
    } finally {
      pluginsLoading.value = false;
    }
  }

  return {
    currentOrganization,
    currentOrganizationId,
    currentUserId,
    currentUserRole,
    isOwner,
    isAdmin,

    members,
    membersMeta,
    membersQuery,
    membersSearchInput,

    invitations,
    invitationsMeta,
    invitationsQuery,
    invitationsSearchInput,

    updateLoading,
    logoLoading,
    membersLoading,
    invitationsLoading,
    deleteLoading,

    organizationInitials,
    generalCurrentValues,

    handleGeneralUpdate,
    handleLogoUpload,
    handleLogoDelete,
    fetchMembers,
    setMembersPage,
    setMembersPageSize,
    handleUpdateMemberRole,
    handleRemoveMember,
    handleTransferOwnership,
    fetchInvitations,
    setInvitationsPage,
    setInvitationsPageSize,
    handleCreateInvitation,
    handleBulkCreateInvitation,
    handleRevokeInvitation,
    handleCopyInvitationCode,
    handleCopyInvitationLink,
    handleDeleteOrganization,

    registryPlugins,
    pluginsLoading,
    fetchRegistryPlugins,
    handleInstallPlugin,
    handleUninstallPlugin,
  };
}
