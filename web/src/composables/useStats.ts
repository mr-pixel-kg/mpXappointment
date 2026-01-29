import { ref, computed, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { statsApi } from '@/api/stats.api';
import { useOrganizationStore } from '@/stores/organization.store';
import { getApiErrorMessage } from '@/utils/error';
import { getCalendarColor } from '@/lib/stats-utils';
import type {
  AppointmentStats,
  StatusStats,
  ClientStats,
  AnalyticsStats,
  AnalyticsPeriod,
  QuotasStats,
  UpcomingStats,
  ActivityStats,
} from '@/types/stats.types';

export type TimeRange = 'today' | 'week' | 'month' | 'total';

export {
  getCalendarColor,
  getStatusClasses,
  formatTime,
  formatDate,
  formatRelativeTime,
  getEventStyle,
  formatEventType,
  getQuotaPercent,
  isQuotaWarning,
} from '@/lib/stats-utils';

export function useStats(getOrganizationId?: () => string | undefined) {
  const organizationStore = useOrganizationStore();
  const { currentOrganizationId: storeOrgId } = storeToRefs(organizationStore);

  const timeRange = ref<TimeRange>('week');
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  const appointments = ref<AppointmentStats | null>(null);
  const status = ref<StatusStats | null>(null);
  const clients = ref<ClientStats | null>(null);
  const analytics = ref<AnalyticsStats | null>(null);
  const quotas = ref<QuotasStats | null>(null);
  const upcoming = ref<UpcomingStats | null>(null);
  const activity = ref<ActivityStats | null>(null);

  const organizationId = computed(() => {
    if (getOrganizationId) {
      return getOrganizationId();
    }
    return storeOrgId.value;
  });

  async function fetchStats(): Promise<void> {
    if (!organizationId.value) {
      error.value = 'No organization selected';
      return;
    }

    isLoading.value = true;
    error.value = null;

    try {
      const [
        appointmentsData,
        statusData,
        clientsData,
        analyticsData,
        quotasData,
        upcomingData,
        activityData,
      ] = await Promise.all([
        statsApi.getAppointmentStats(organizationId.value),
        statsApi.getStatusStats(organizationId.value),
        statsApi.getClientStats(organizationId.value),
        statsApi.getAnalyticsStats(organizationId.value, timeRange.value as AnalyticsPeriod),
        statsApi.getQuotasStats(organizationId.value),
        statsApi.getUpcomingStats(organizationId.value, 5),
        statsApi.getActivityStats(organizationId.value, 5),
      ]);

      appointments.value = appointmentsData;
      status.value = statusData;
      clients.value = clientsData;
      analytics.value = analyticsData;
      quotas.value = quotasData;
      upcoming.value = upcomingData;
      activity.value = activityData;
    } catch (e) {
      error.value = getApiErrorMessage(e);
    } finally {
      isLoading.value = false;
    }
  }

  async function refetchAnalytics(): Promise<void> {
    if (!organizationId.value) return;
    try {
      analytics.value = await statsApi.getAnalyticsStats(
        organizationId.value,
        timeRange.value as AnalyticsPeriod,
      );
    } catch (e) {
      console.error('Failed to refetch analytics:', e);
    }
  }

  const hasData = computed(
    () =>
      appointments.value !== null &&
      status.value !== null &&
      clients.value !== null &&
      quotas.value !== null,
  );

  const currentAppointmentStats = computed(() => {
    if (!appointments.value) return null;
    return appointments.value[timeRange.value];
  });

  const appointmentChartData = computed(() => {
    if (!appointments.value?.series) return [];

    const series = appointments.value.series;

    if (timeRange.value === 'total') {
      if (!series.monthly) return [];
      return series.monthly.map((item) => ({
        date: new Date(item.month + '-01'),
        value: item.value,
        label: item.month,
      }));
    }

    if (timeRange.value === 'month') {
      if (!series.daily) return [];
      return series.daily.map((item) => ({
        date: new Date(item.date),
        value: item.value,
        label: item.date,
      }));
    }

    if (timeRange.value === 'today') {
      if (!series.hourly) return [];
      const now = new Date();
      const todayBase = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return series.hourly.map((item) => ({
        date: new Date(todayBase.getTime() + item.hour * 60 * 60 * 1000),
        value: item.value,
        label: `${item.hour}:00`,
      }));
    }

    if (!series.daily) return [];
    const last7Days = series.daily.slice(-7);
    return last7Days.map((item) => ({
      date: new Date(item.date),
      value: item.value,
      label: item.date,
    }));
  });

  const calendarBreakdownData = computed(() => {
    if (!analytics.value?.calendarBreakdown) return [];
    return analytics.value.calendarBreakdown.map((item, index) => ({
      calendarId: item.calendarId,
      calendarName: item.calendarName,
      count: item.count,
      percentage: item.percentage,
      fill: getCalendarColor(item.calendarColor, index),
    }));
  });

  const calendarTotal = computed(() => {
    return calendarBreakdownData.value.reduce((sum, item) => sum + item.count, 0);
  });

  const peakDaysData = computed(() => {
    if (!analytics.value?.peakDays) return [];
    return analytics.value.peakDays.map((item) => ({
      dayOfWeek: item.dayOfWeek,
      dayName: item.dayName,
      count: item.count,
      percentage: item.percentage,
    }));
  });

  const maxPeakDayCount = computed(() => {
    if (!peakDaysData.value.length) return 0;
    return Math.max(...peakDaysData.value.map((d) => d.count));
  });

  watch(organizationId, () => {
    if (organizationId.value) {
      fetchStats();
    }
  });

  watch(timeRange, () => {
    if (organizationId.value) {
      refetchAnalytics();
    }
  });

  if (organizationId.value) {
    fetchStats();
  }

  return {
    timeRange,

    appointments,
    status,
    clients,
    analytics,
    quotas,
    upcoming,
    activity,

    currentAppointmentStats,
    appointmentChartData,
    calendarBreakdownData,
    calendarTotal,
    peakDaysData,
    maxPeakDayCount,

    isLoading,
    hasData,
    error,

    refetchAll: fetchStats,
  };
}
