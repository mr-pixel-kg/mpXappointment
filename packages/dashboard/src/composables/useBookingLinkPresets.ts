import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { bookingLinkPresetsApi } from '@/api/booking-link-presets.api';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  BookingLinkPresetResponseDto,
  BookingLinkPresetQueryDto,
  CreateBookingLinkPresetDto,
  UpdateBookingLinkPresetDto,
  PaginationMeta,
} from '@/types';

export function useBookingLinkPresets() {
  const { t } = useI18n();
  const uiStore = useUiPreferencesStore();

  const presets = ref<BookingLinkPresetResponseDto[]>([]);
  const presetsMeta = ref<PaginationMeta | null>(null);
  const presetsQuery = ref<BookingLinkPresetQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:booking-presets', 10),
    search: uiStore.get<string>('search:booking-presets', '') || undefined,
  });
  const searchInput = ref(uiStore.get<string>('search:booking-presets', ''));

  const isLoading = ref(false);
  const createLoading = ref(false);
  const updateLoading = ref(false);
  const revokeLoading = ref(false);
  const deleteLoading = ref(false);

  const debouncedSearch = useDebounceFn(() => {
    presetsQuery.value = {
      ...presetsQuery.value,
      search: searchInput.value || undefined,
      page: 1,
    };
  }, 300);

  watch(searchInput, (value) => {
    uiStore.set('search:booking-presets', value);
    debouncedSearch();
  });

  async function fetchPresets(organizationId: string, calendarId: string, calendarFormId: string) {
    isLoading.value = true;
    try {
      const response = await bookingLinkPresetsApi.findAll(
        organizationId,
        calendarId,
        calendarFormId,
        presetsQuery.value,
      );
      presets.value = response.items;
      presetsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.presetsSheet.loadError')));
    } finally {
      isLoading.value = false;
    }
  }

  function setPage(page: number) {
    presetsQuery.value = { ...presetsQuery.value, page };
  }

  function setPageSize(limit: number) {
    uiStore.set('pageSize:booking-presets', limit);
    presetsQuery.value = { ...presetsQuery.value, limit, page: 1 };
  }

  function reset() {
    presets.value = [];
    presetsMeta.value = null;
    presetsQuery.value = { page: 1, limit: uiStore.get<number>('pageSize:booking-presets', 10) };
    searchInput.value = '';
  }

  async function handleCreate(
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    dto: CreateBookingLinkPresetDto,
  ): Promise<boolean> {
    createLoading.value = true;
    try {
      await bookingLinkPresetsApi.create(organizationId, calendarId, calendarFormId, dto);
      await fetchPresets(organizationId, calendarId, calendarFormId);
      toast.success(t('calendars.settings.presetsSheet.createSuccess'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.presetsSheet.createError')));
      return false;
    } finally {
      createLoading.value = false;
    }
  }

  async function handleUpdate(
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
    dto: UpdateBookingLinkPresetDto,
  ): Promise<boolean> {
    updateLoading.value = true;
    try {
      await bookingLinkPresetsApi.update(organizationId, calendarId, calendarFormId, presetId, dto);
      await fetchPresets(organizationId, calendarId, calendarFormId);
      toast.success(t('calendars.settings.presetsSheet.updateSuccess'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.presetsSheet.updateError')));
      return false;
    } finally {
      updateLoading.value = false;
    }
  }

  async function handleRevoke(
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
  ): Promise<boolean> {
    revokeLoading.value = true;
    try {
      await bookingLinkPresetsApi.revoke(organizationId, calendarId, calendarFormId, presetId);
      await fetchPresets(organizationId, calendarId, calendarFormId);
      toast.success(t('calendars.settings.presetsSheet.revokeSuccess'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.presetsSheet.revokeError')));
      return false;
    } finally {
      revokeLoading.value = false;
    }
  }

  async function handleDelete(
    organizationId: string,
    calendarId: string,
    calendarFormId: string,
    presetId: string,
  ): Promise<boolean> {
    deleteLoading.value = true;
    try {
      await bookingLinkPresetsApi.remove(organizationId, calendarId, calendarFormId, presetId);
      await fetchPresets(organizationId, calendarId, calendarFormId);
      toast.success(t('calendars.settings.presetsSheet.deleteSuccess'));
      return true;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.settings.presetsSheet.deleteError')));
      return false;
    } finally {
      deleteLoading.value = false;
    }
  }

  return {
    presets,
    presetsMeta,
    presetsQuery,
    searchInput,
    isLoading,
    createLoading,
    updateLoading,
    revokeLoading,
    deleteLoading,
    fetchPresets,
    setPage,
    setPageSize,
    reset,
    handleCreate,
    handleUpdate,
    handleRevoke,
    handleDelete,
  };
}
