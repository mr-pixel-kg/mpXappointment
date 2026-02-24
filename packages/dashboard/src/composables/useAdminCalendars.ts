import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { calendarsApi } from '@/api/calendars.api';
import { getApiErrorMessage } from '@/utils/error';
import type {
  AdminCalendarResponseDto,
  AdminCalendarQueryDto,
  PaginationMeta,
  SortOrder,
} from '@/types';
import { AdminCalendarSortField } from '@/types';

export function useAdminCalendars() {
  const { t } = useI18n();

  const calendars = ref<AdminCalendarResponseDto[]>([]);
  const calendarsMeta = ref<PaginationMeta | null>(null);
  const calendarsQuery = ref<AdminCalendarQueryDto>({
    page: 1,
    limit: 10,
    sortBy: AdminCalendarSortField.CREATED_AT,
    sortOrder: 'desc' as SortOrder,
  });
  const calendarsSearchInput = ref('');
  const calendarsLoading = ref(false);

  const debouncedCalendarsSearch = useDebounceFn((value: string) => {
    calendarsQuery.value = { ...calendarsQuery.value, search: value || undefined, page: 1 };
    void fetchCalendars();
  }, 300);

  watch(calendarsSearchInput, (value) => {
    debouncedCalendarsSearch(value);
  });

  async function fetchCalendars() {
    calendarsLoading.value = true;
    try {
      const response = await calendarsApi.findAllAdmin(calendarsQuery.value);
      calendars.value = response.items;
      calendarsMeta.value = response.meta;
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('errors.generic')));
    } finally {
      calendarsLoading.value = false;
    }
  }

  function setCalendarsPage(page: number) {
    calendarsQuery.value = { ...calendarsQuery.value, page };
    void fetchCalendars();
  }

  function setCalendarsPageSize(limit: number) {
    calendarsQuery.value = { ...calendarsQuery.value, limit, page: 1 };
    void fetchCalendars();
  }

  function setCalendarsFilter(filters: Partial<AdminCalendarQueryDto>) {
    calendarsQuery.value = { ...calendarsQuery.value, ...filters, page: 1 };
    void fetchCalendars();
  }

  function setCalendarsSort(sortBy: AdminCalendarQueryDto['sortBy'], sortOrder?: SortOrder) {
    if (calendarsQuery.value.sortBy === sortBy && !sortOrder) {
      calendarsQuery.value.sortOrder = calendarsQuery.value.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      calendarsQuery.value.sortBy = sortBy;
      calendarsQuery.value.sortOrder = sortOrder ?? 'desc';
    }
    calendarsQuery.value.page = 1;
    void fetchCalendars();
  }

  return {
    calendars,
    calendarsMeta,
    calendarsQuery,
    calendarsSearchInput,
    calendarsLoading,
    fetchCalendars,
    setCalendarsPage,
    setCalendarsPageSize,
    setCalendarsFilter,
    setCalendarsSort,
  };
}
