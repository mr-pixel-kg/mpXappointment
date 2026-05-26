import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useDebounceFn } from '@vueuse/core';
import { calendarsApi } from '@/api/calendars.api';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { useCalendarStore } from '@/stores/calendar.store';
import { useOrganizationStore } from '@/stores/organization.store';
import { useAuthStore } from '@/stores/auth.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  UpdateCalendarDto,
  CalendarMemberResponseDto,
  AddCalendarMemberDto,
  CalendarRole,
  PaginationMeta,
  CalendarMemberQueryDto,
  CalendarFormResponseDto,
  CalendarFormQueryDto,
  AttachFormDto,
  UpdateCalendarFormDto,
} from '@/types';

export function useCalendarSettings() {
  const router = useRouter();
  const { t } = useI18n();

  const calendarStore = useCalendarStore();
  const organizationStore = useOrganizationStore();
  const authStore = useAuthStore();
  const uiStore = useUiPreferencesStore();

  const { currentCalendar, currentCalendarId, isOwner, isEditor, currentUserRole } =
    storeToRefs(calendarStore);

  const { currentOrganizationId, currentOrganizationSlug } = storeToRefs(organizationStore);

  const members = ref<CalendarMemberResponseDto[]>([]);
  const membersMeta = ref<PaginationMeta | null>(null);
  const membersQuery = ref<CalendarMemberQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:calendar-members', 10),
    search: uiStore.get<string>('search:calendar-members', ''),
  });
  const membersSearchInput = ref(uiStore.get<string>('search:calendar-members', ''));

  const calendarForms = ref<CalendarFormResponseDto[]>([]);
  const calendarFormsMeta = ref<PaginationMeta | null>(null);
  const calendarFormsQuery = ref<CalendarFormQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:calendar-forms', 10),
    search: uiStore.get<string>('search:calendar-forms', ''),
  });
  const calendarFormsSearchInput = ref(uiStore.get<string>('search:calendar-forms', ''));

  const updateLoading = ref(false);
  const membersLoading = ref(false);
  const addMemberLoading = ref(false);
  const deleteLoading = ref(false);
  const avatarLoading = ref(false);
  const calendarFormsLoading = ref(false);
  const attachFormLoading = ref(false);
  const updateCalendarFormLoading = ref(false);

  const currentUserId = computed(() => authStore.user?.id ?? null);

  const generalCurrentValues = computed(() => ({
    name: currentCalendar.value?.name ?? '',
    slug: currentCalendar.value?.slug ?? '',
    description: currentCalendar.value?.description ?? '',
    color: currentCalendar.value?.color ?? '',
    visibility: currentCalendar.value?.visibility ?? 'private',
    isActive: currentCalendar.value?.isActive ?? true,
    timezone: currentCalendar.value?.timezone ?? 'UTC',
    tagIds: currentCalendar.value?.tags?.map((t) => t.id) ?? [],
  }));

  const policyCurrentValues = computed(() => ({
    bufferBeforeMin: currentCalendar.value?.bufferBeforeMin ?? 0,
    bufferAfterMin: currentCalendar.value?.bufferAfterMin ?? 0,
    minBookingNoticeMin: currentCalendar.value?.minBookingNoticeMin ?? 0,
    maxAdvanceBookingDays: currentCalendar.value?.maxAdvanceBookingDays ?? null,
    allowCancellation: currentCalendar.value?.allowCancellation ?? true,
    cancellationCutoffMin: currentCalendar.value?.cancellationCutoffMin ?? null,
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
    uiStore.set('search:calendar-members', value);
    debouncedMembersSearch(value);
  });

  function setMembersPage(page: number) {
    membersQuery.value = { ...membersQuery.value, page };
    void fetchMembers();
  }

  function setMembersPageSize(limit: number) {
    uiStore.set('pageSize:calendar-members', limit);
    membersQuery.value = { ...membersQuery.value, limit, page: 1 };
    void fetchMembers();
  }

  async function handleGeneralUpdate(data: UpdateCalendarDto) {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    updateLoading.value = true;
    try {
      const updated = await calendarsApi.update(
        currentOrganizationId.value,
        currentCalendarId.value,
        data,
      );
      calendarStore.updateCurrentCalendar(updated);
      toast.success(t('calendars.settings.messages.updated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.updateError')));
    } finally {
      updateLoading.value = false;
    }
  }

  async function fetchMembers() {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    membersLoading.value = true;
    try {
      const response = await calendarsApi.listMembers(
        currentOrganizationId.value,
        currentCalendarId.value,
        membersQuery.value,
      );
      members.value = response.items;
      membersMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.membersLoadError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleAddMember(data: AddCalendarMemberDto): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    addMemberLoading.value = true;
    try {
      await calendarsApi.addMember(currentOrganizationId.value, currentCalendarId.value, data);
      await void fetchMembers();
      toast.success(t('calendars.settings.messages.memberAdded'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.memberAddError')));
      return false;
    } finally {
      addMemberLoading.value = false;
    }
  }

  async function handleUpdateMemberRole(memberId: string, role: CalendarRole) {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    membersLoading.value = true;
    try {
      await calendarsApi.updateMemberRole(
        currentOrganizationId.value,
        currentCalendarId.value,
        memberId,
        { role },
      );
      await void fetchMembers();
      toast.success(t('calendars.settings.messages.roleUpdated'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.roleUpdateError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    membersLoading.value = true;
    try {
      await calendarsApi.removeMember(
        currentOrganizationId.value,
        currentCalendarId.value,
        memberId,
      );
      await void fetchMembers();
      toast.success(t('calendars.settings.messages.memberRemoved'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.memberRemoveError')));
    } finally {
      membersLoading.value = false;
    }
  }

  async function handleDeleteCalendar() {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    deleteLoading.value = true;
    try {
      await calendarsApi.delete(currentOrganizationId.value, currentCalendarId.value);
      toast.success(t('calendars.settings.messages.deleted'));
      calendarStore.clearCurrent();
      await router.push({
        name: 'organization-calendars',
        params: { orgSlug: currentOrganizationSlug.value },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.deleteError')));
    } finally {
      deleteLoading.value = false;
    }
  }

  async function handleLeaveCalendar() {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    deleteLoading.value = true;
    try {
      await calendarsApi.leave(currentOrganizationId.value, currentCalendarId.value);
      toast.success(t('calendars.settings.messages.left'));
      calendarStore.clearCurrent();
      await router.push({
        name: 'organization-calendars',
        params: { orgSlug: currentOrganizationSlug.value },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.leaveError')));
    } finally {
      deleteLoading.value = false;
    }
  }

  async function handleUploadAvatar(file: File) {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    avatarLoading.value = true;
    try {
      const updated = await calendarsApi.uploadAvatar(
        currentOrganizationId.value,
        currentCalendarId.value,
        file,
      );
      calendarStore.updateCurrentCalendar(updated);
      toast.success(t('calendars.settings.messages.avatarUploaded'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.avatarUploadError')));
    } finally {
      avatarLoading.value = false;
    }
  }

  async function handleDeleteAvatar() {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    avatarLoading.value = true;
    try {
      const updated = await calendarsApi.deleteAvatar(
        currentOrganizationId.value,
        currentCalendarId.value,
      );
      calendarStore.updateCurrentCalendar(updated);
      toast.success(t('calendars.settings.messages.avatarDeleted'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.avatarDeleteError')));
    } finally {
      avatarLoading.value = false;
    }
  }

  const debouncedFormsSearch = useDebounceFn((value: string) => {
    calendarFormsQuery.value = {
      ...calendarFormsQuery.value,
      search: value,
      page: 1,
    };
    void fetchCalendarForms();
  }, 300);

  watch(calendarFormsSearchInput, (value) => {
    uiStore.set('search:calendar-forms', value);
    debouncedFormsSearch(value);
  });

  function setCalendarFormsPage(page: number) {
    calendarFormsQuery.value = { ...calendarFormsQuery.value, page };
    void fetchCalendarForms();
  }

  function setCalendarFormsPageSize(limit: number) {
    uiStore.set('pageSize:calendar-forms', limit);
    calendarFormsQuery.value = { ...calendarFormsQuery.value, limit, page: 1 };
    void fetchCalendarForms();
  }

  async function fetchCalendarForms() {
    if (!currentOrganizationId.value || !currentCalendarId.value) return;

    calendarFormsLoading.value = true;
    try {
      const response = await calendarFormsApi.findAll(
        currentOrganizationId.value,
        currentCalendarId.value,
        calendarFormsQuery.value,
      );
      calendarForms.value = response.items;
      calendarFormsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.formsLoadError')));
    } finally {
      calendarFormsLoading.value = false;
    }
  }

  async function handleAttachForm(data: AttachFormDto): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    attachFormLoading.value = true;
    try {
      await calendarFormsApi.attach(currentOrganizationId.value, currentCalendarId.value, data);
      await fetchCalendarForms();
      toast.success(t('calendars.settings.messages.formAttached'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.formAttachError')));
      return false;
    } finally {
      attachFormLoading.value = false;
    }
  }

  async function handleUpdateCalendarForm(
    calendarFormId: string,
    data: UpdateCalendarFormDto,
  ): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    updateCalendarFormLoading.value = true;
    try {
      await calendarFormsApi.update(
        currentOrganizationId.value,
        currentCalendarId.value,
        calendarFormId,
        data,
      );
      await fetchCalendarForms();
      toast.success(t('calendars.settings.messages.formUpdated'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.formUpdateError')));
      return false;
    } finally {
      updateCalendarFormLoading.value = false;
    }
  }

  async function handleDetachForm(calendarFormId: string): Promise<boolean> {
    if (!currentOrganizationId.value || !currentCalendarId.value) return false;

    calendarFormsLoading.value = true;
    try {
      await calendarFormsApi.detach(
        currentOrganizationId.value,
        currentCalendarId.value,
        calendarFormId,
      );
      await fetchCalendarForms();
      toast.success(t('calendars.settings.messages.formDetached'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.messages.formDetachError')));
      return false;
    } finally {
      calendarFormsLoading.value = false;
    }
  }

  return {
    currentCalendar,
    currentCalendarId,
    currentOrganizationSlug,
    currentUserId,
    currentUserRole,
    isOwner,
    isEditor,

    members,
    membersMeta,
    membersQuery,
    membersSearchInput,

    calendarForms,
    calendarFormsMeta,
    calendarFormsQuery,
    calendarFormsSearchInput,

    updateLoading,
    membersLoading,
    addMemberLoading,
    deleteLoading,
    avatarLoading,
    calendarFormsLoading,
    attachFormLoading,
    updateCalendarFormLoading,

    generalCurrentValues,
    policyCurrentValues,

    handleGeneralUpdate,
    fetchMembers,
    setMembersPage,
    setMembersPageSize,
    handleAddMember,
    handleUpdateMemberRole,
    handleRemoveMember,
    handleDeleteCalendar,
    handleLeaveCalendar,
    handleUploadAvatar,
    handleDeleteAvatar,

    fetchCalendarForms,
    setCalendarFormsPage,
    setCalendarFormsPageSize,
    handleAttachForm,
    handleUpdateCalendarForm,
    handleDetachForm,
  };
}
