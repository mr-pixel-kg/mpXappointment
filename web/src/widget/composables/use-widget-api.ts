import axios, { type AxiosInstance } from "axios";
import { resolveApiUrl } from "@/services/client";
import type { CalendarInfo, OrganizationInfo } from "../types";

function createWidgetApiClient(): AxiosInstance {
  const baseURL = resolveApiUrl();

  return axios.create({
    baseURL,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    timeout: 15000,
  });
}

export function useWidgetApi() {
  const apiClient = createWidgetApiClient();

  const formatApiError = (error: any): Error => {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "An unexpected error occurred";
    return new Error(message);
  };

  return {
    async getOrganization(organizationSlug: string): Promise<OrganizationInfo> {
      try {
        const response = await apiClient.get<OrganizationInfo>(
          `/external/organization/${organizationSlug}`,
        );
        return response.data;
      } catch (error) {
        throw formatApiError(error);
      }
    },

    async getCalendar(
      organizationSlug: string,
      calendarSlug: string,
    ): Promise<CalendarInfo> {
      try {
        const response = await apiClient.get<CalendarInfo>(
          `/external/calendar/${organizationSlug}/${calendarSlug}`,
        );
        return response.data;
      } catch (error) {
        throw formatApiError(error);
      }
    },
  };
}
