import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useDebounceFn } from '@vueuse/core';
import { formsApi } from '@/api/forms.api';
import { useFormStore } from '@/stores/form.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  UpdateFormDto,
  FormMemberResponseDto,
  AddFormMemberDto,
  FormRole,
  PaginationMeta,
  FormMemberQueryDto,
} from '@/types';

export function useFormSettings() {
  const router = useRouter();
  const { t } = useI18n();

  const formStore = useFormStore();
  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();
  const uiStore = useUiPreferencesStore();

  const { currentForm, currentFormId, isOwner, isEditor, currentUserRole } = storeToRefs(formStore);

  const { currentOrganizationId, currentOrganizationSlug } = storeToRefs(organizationStore);

  const members = ref<FormMemberResponseDto[]>([]);
  const membersMeta = ref<PaginationMeta | null>(null);
  const membersQuery = ref<FormMemberQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:form-members', 10),
    search: uiStore.get<string>('search:form-members', ''),
  });
  const membersSearchInput = ref(uiStore.get<string>('search:form-members', ''));

  const updateLoading = ref(false);
  const membersLoading = ref(false);
  const addMemberLoading = ref(false);
  const deleteLoading = ref(false);
  const faviconLoading = ref(false);

  const currentUserId = computed(() => authStore.user?.id ?? null);

  const generalCurrentValues = computed(() => ({
    name: currentForm.value?.name ?? '',
    slug: currentForm.value?.slug ?? '',
    description: currentForm.value?.description ?? '',
    color: currentForm.value?.color ?? '',
    visibility: currentForm.value?.visibility ?? 'private',
    isActive: currentForm.value?.isActive ?? true,
    browserTitle: currentForm.value?.browserTitle ?? '',
    stepper: currentForm.value?.stepper ?? true,
    tagIds: currentForm.value?.tags?.map((t) => t.id) ?? [],
  }));

  const debouncedMembersSearch = useDebounceFn((value: string) => {
    membersQuery.value = {
      ...membersQuery.value,
      search: value,
      page: 1,
    };
    void fetchMembers();
  }, 300);

  watch(membersSearchInput, (value) => {
    uiStore.set('search:form-members', value);
    debouncedMembersSearch(value);
  });

  function setMembersPage(page: number) {
    membersQuery.value = { ...membersQuery.value, page };
    void fetchMembers();
  }

  function setMembersPageSize(limit: number) {
    uiStore.set('pageSize:form-members', limit);
    membersQuery.value = { ...membersQuery.value, limit, page: 1 };
    void fetchMembers();
  }

  async function handleGeneralUpdate(data: UpdateFormDto) {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    updateLoading.value = true;
    try {
      const updated = await formsApi.update(currentOrganizationId.value, currentFormId.value, data);
      formStore.updateCurrentForm(updated);
      toast.success(t('forms.settings.messages.updated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.updateError')));
    } finally {
      updateLoading.value = false;
    }
  }

  async function fetchMembers() {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    membersLoading.value = true;
    try {
      const response = await formsApi.listMembers(
        currentOrganizationId.value,
        currentFormId.value,
        membersQuery.value,
      );
      members.value = response.items;
      membersMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.membersLoadError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleAddMember(data: AddFormMemberDto): Promise<boolean> {
    if (!currentOrganizationId.value || !currentFormId.value) return false;

    addMemberLoading.value = true;
    try {
      await formsApi.addMember(currentOrganizationId.value, currentFormId.value, data);
      await void fetchMembers();
      toast.success(t('forms.settings.messages.memberAdded'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.memberAddError')));
      return false;
    } finally {
      addMemberLoading.value = false;
    }
  }

  async function handleUpdateMemberRole(memberId: string, role: FormRole) {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    membersLoading.value = true;
    try {
      await formsApi.updateMemberRole(currentOrganizationId.value, currentFormId.value, memberId, {
        role,
      });
      await void fetchMembers();
      toast.success(t('forms.settings.messages.roleUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.roleUpdateError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    membersLoading.value = true;
    try {
      await formsApi.removeMember(currentOrganizationId.value, currentFormId.value, memberId);
      await void fetchMembers();
      toast.success(t('forms.settings.messages.memberRemoved'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.memberRemoveError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleDeleteForm() {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    deleteLoading.value = true;
    try {
      await formsApi.delete(currentOrganizationId.value, currentFormId.value);
      toast.success(t('forms.settings.messages.deleted'));
      formStore.clearCurrent();
      await router.push({
        name: 'organization-forms',
        params: { orgSlug: currentOrganizationSlug.value },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.deleteError')));
    } finally {
      deleteLoading.value = false;
    }
  }

  async function handleUploadFavicon(file: File) {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    faviconLoading.value = true;
    try {
      const updated = await formsApi.uploadFavicon(
        currentOrganizationId.value,
        currentFormId.value,
        file,
      );
      formStore.updateCurrentForm(updated);
      toast.success(t('forms.settings.favicon.uploaded'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.favicon.uploadError')));
    } finally {
      faviconLoading.value = false;
    }
  }

  async function handleDeleteFavicon() {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    faviconLoading.value = true;
    try {
      const updated = await formsApi.deleteFavicon(
        currentOrganizationId.value,
        currentFormId.value,
      );
      formStore.updateCurrentForm(updated);
      toast.success(t('forms.settings.favicon.deleted'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.favicon.deleteError')));
    } finally {
      faviconLoading.value = false;
    }
  }

  async function handleLeaveForm() {
    if (!currentOrganizationId.value || !currentFormId.value) return;

    deleteLoading.value = true;
    try {
      await formsApi.leave(currentOrganizationId.value, currentFormId.value);
      toast.success(t('forms.settings.messages.left'));
      formStore.clearCurrent();
      await router.push({
        name: 'organization-forms',
        params: { orgSlug: currentOrganizationSlug.value },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('forms.settings.messages.leaveError')));
    } finally {
      deleteLoading.value = false;
    }
  }

  return {
    currentForm,
    currentFormId,
    currentUserId,
    currentUserRole,
    isOwner,
    isEditor,

    members,
    membersMeta,
    membersQuery,
    membersSearchInput,

    updateLoading,
    membersLoading,
    addMemberLoading,
    deleteLoading,
    faviconLoading,

    generalCurrentValues,

    handleGeneralUpdate,
    handleUploadFavicon,
    handleDeleteFavicon,
    fetchMembers,
    setMembersPage,
    setMembersPageSize,
    handleAddMember,
    handleUpdateMemberRole,
    handleRemoveMember,
    handleDeleteForm,
    handleLeaveForm,
  };
}
