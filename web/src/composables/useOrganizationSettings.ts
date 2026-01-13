import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { organizationsApi } from '@/api/organizations.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  UpdateOrganizationDto,
  MemberResponseDto,
  InvitationResponseDto,
  CreateInvitationDto,
  OrganizationRole,
} from '@/types';

export function useOrganizationSettings() {
  const router = useRouter();
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();

  const { currentOrganization, currentOrganizationId, isOwner, isAdmin, currentUserRole } =
    storeToRefs(organizationStore);

  const members = ref<MemberResponseDto[]>([]);
  const invitations = ref<InvitationResponseDto[]>([]);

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
      const response = await organizationsApi.listMembers(currentOrganizationId.value, {
        limit: 100,
      });
      members.value = response.items;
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
      await fetchMembers();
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
      await fetchMembers();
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
      const response = await organizationsApi.listInvitations(currentOrganizationId.value, {
        limit: 100,
      });
      invitations.value = response.items;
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
      await fetchInvitations();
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

  async function handleRevokeInvitation(invitationId: string) {
    if (!currentOrganizationId.value) return;

    invitationsLoading.value = true;
    try {
      await organizationsApi.revokeInvitation(currentOrganizationId.value, invitationId);
      await fetchInvitations();
      toast.success(t('organizations.settings.messages.invitationRevoked'));
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('organizations.settings.messages.invitationRevokeError')),
      );
    } finally {
      invitationsLoading.value = false;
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

  return {
    currentOrganization,
    currentOrganizationId,
    currentUserId,
    currentUserRole,
    isOwner,
    isAdmin,

    members,
    invitations,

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
    handleUpdateMemberRole,
    handleRemoveMember,
    fetchInvitations,
    handleCreateInvitation,
    handleRevokeInvitation,
    handleDeleteOrganization,
  };
}
