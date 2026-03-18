import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { storeToRefs } from 'pinia';
import { useDebounceFn } from '@vueuse/core';
import { calendarsApi } from '@/api/calendars.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { useUiPreferencesStore } from '@/stores/ui-preferences.store';
import { getApiErrorMessage } from '@/utils/error';
import type {
  CalendarResponseDto,
  CreateCalendarDto,
  CalendarQueryDto,
  PaginationMeta,
} from '@/types';

export function useCalendars() {
  const { t } = useI18n();

  const organizationStore = useOrganizationStore();
  const { currentOrganizationId } = storeToRefs(organizationStore);
  const uiStore = useUiPreferencesStore();

  const calendars = ref<CalendarResponseDto[]>([]);
  const calendarsMeta = ref<PaginationMeta | null>(null);
  const calendarsQuery = ref<CalendarQueryDto>({
    page: 1,
    limit: uiStore.get<number>('pageSize:calendars', 12),
    search: uiStore.get<string>('search:calendars', ''),
  });
  const calendarsSearchInput = ref(uiStore.get<string>('search:calendars', ''));

  const calendarsLoading = ref(false);
  const createLoading = ref(false);

  const debouncedCalendarsSearch = useDebounceFn((value: string) => {
    calendarsQuery.value = {
      ...calendarsQuery.value,
      search: value,
      page: 1,
    };
    void fetchCalendars();
  }, 300);

  watch(calendarsSearchInput, (value) => {
    uiStore.set('search:calendars', value);
    debouncedCalendarsSearch(value);
  });

  watch(currentOrganizationId, (newOrgId, oldOrgId) => {
    if (newOrgId && newOrgId !== oldOrgId) {
      calendars.value = [];
      calendarsMeta.value = null;
      calendarsQuery.value = {
        page: 1,
        limit: uiStore.get<number>('pageSize:calendars', 12),
        search: '',
      };
      calendarsSearchInput.value = '';
      void fetchCalendars();
    }
  });

  function setCalendarsPage(page: number) {
    calendarsQuery.value = { ...calendarsQuery.value, page };
    void fetchCalendars();
  }

  function setCalendarsPageSize(limit: number) {
    uiStore.set('pageSize:calendars', limit);
    calendarsQuery.value = { ...calendarsQuery.value, limit, page: 1 };
    void fetchCalendars();
  }

  function setCalendarsFilter(filters: Partial<CalendarQueryDto>) {
    calendarsQuery.value = { ...calendarsQuery.value, ...filters, page: 1 };
    void fetchCalendars();
  }

  async function fetchCalendars() {
    if (!currentOrganizationId.value) return;

    calendarsLoading.value = true;
    try {
      const response = await calendarsApi.findAll(
        currentOrganizationId.value,
        calendarsQuery.value,
      );
      calendars.value = response.items;
      calendarsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.messages.loadError')));
    } finally {
      calendarsLoading.value = false;
    }
  }

  async function handleCreateCalendar(
    data: CreateCalendarDto,
  ): Promise<CalendarResponseDto | null> {
    if (!currentOrganizationId.value) return null;

    createLoading.value = true;
    try {
      const calendar = await calendarsApi.create(currentOrganizationId.value, data);
      toast.success(t('calendars.messages.created'));
      await fetchCalendars();
      return calendar;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('calendars.messages.createError')));
      return null;
    } finally {
      createLoading.value = false;
    }
  }

  return {
    currentOrganizationId,

    calendars,
    calendarsMeta,
    calendarsQuery,
    calendarsSearchInput,

    calendarsLoading,
    createLoading,

    fetchCalendars,
    setCalendarsPage,
    setCalendarsPageSize,
    setCalendarsFilter,
    handleCreateCalendar,
  };
}
