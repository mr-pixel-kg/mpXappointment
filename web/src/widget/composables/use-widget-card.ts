import { ref } from "vue";
import { useWidgetApi } from "./use-widget-api.ts";
import type { CalendarInfo, OrganizationInfo } from "../types";

export function useWidgetCard(calendarSlug: string, organizationSlug: string) {
  const api = useWidgetApi();

  const isLoading = ref(false);
  const error = ref<string | null>(null);
  const calendar = ref<CalendarInfo | null>(null);
  const organization = ref<OrganizationInfo | null>(null);

  const fetchCalendar = async () => {
    try {
      calendar.value = await api.getCalendar(organizationSlug, calendarSlug);
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : "Failed to load calendar";
      console.error("Failed to fetch calendar:", err);
      throw err;
    }
  };

  const fetchOrganization = async () => {
    try {
      organization.value = await api.getOrganization(organizationSlug);
    } catch (err) {
      console.error("Failed to fetch organization:", err);
    }
  };

  const init = async () => {
    isLoading.value = true;
    error.value = null;

    try {
      await Promise.all([fetchCalendar(), fetchOrganization()]);
    } catch {
    } finally {
      isLoading.value = false;
    }
  };

  const getBookingUrl = (): string => {
    return `/${organizationSlug}/${calendarSlug}`;
  };

  return {
    isLoading,
    error,
    calendar,
    organization,
    init,
    getBookingUrl,
  };
}
