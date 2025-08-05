import apiClient from "./client.ts";

import type {
  PluginConfigurationSchema,
  PluginInfo,
  PluginConfig,
  CalendarPluginConfig,
  CreatePluginConfigPayload,
  CreateCalendarPluginConfigPayload,
  UpdatePluginConfigPayload,
  UpdateCalendarPluginConfigPayload,
  TestPluginConnectionResponse,
  PluginHealth,
  PluginHealthSummary,
  PluginServiceState,
  PluginMetrics,
  PluginActivityLog,
} from "@/types/plugin.types";

const PluginService = {
  state: {
    isLoading: false,
    error: null,
    lastUpdated: null,
  } as PluginServiceState,

  async getAvailablePlugins(orgId: string): Promise<PluginInfo[]> {
    try {
      this.state.isLoading = true;
      this.state.error = null;

      const response = await apiClient.get<PluginInfo[]>(
        `/organizations/${orgId}/plugins/available`,
      );

      this.state.lastUpdated = new Date().toISOString();
      return response.data;
    } catch (error: any) {
      this.state.error = formatApiError(error).message;
      throw formatApiError(error);
    } finally {
      this.state.isLoading = false;
    }
  },

  async getPluginConfigs(orgId: string): Promise<PluginConfig[]> {
    try {
      this.state.isLoading = true;
      this.state.error = null;

      const response = await apiClient.get<PluginConfig[]>(
        `/organizations/${orgId}/plugins`,
      );

      this.state.lastUpdated = new Date().toISOString();
      return response.data;
    } catch (error: any) {
      this.state.error = formatApiError(error).message;
      throw formatApiError(error);
    } finally {
      this.state.isLoading = false;
    }
  },

  async getPluginConfig(
    orgId: string,
    pluginName: string,
  ): Promise<PluginConfig> {
    try {
      const response = await apiClient.get<PluginConfig>(
        `/organizations/${orgId}/plugins/${pluginName}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getOrganizationConfigurationSchema(
    orgId: string,
    pluginName: string,
  ): Promise<PluginConfigurationSchema> {
    try {
      const response = await apiClient.get<PluginConfigurationSchema>(
        `/organizations/${orgId}/plugins/${pluginName}/schema/organization`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getCalendarConfigurationSchema(
    orgId: string,
    pluginName: string,
  ): Promise<PluginConfigurationSchema> {
    try {
      const response = await apiClient.get<PluginConfigurationSchema>(
        `/organizations/${orgId}/plugins/${pluginName}/schema/calendar`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async createPluginConfig(
    orgId: string,
    payload: CreatePluginConfigPayload,
  ): Promise<PluginConfig> {
    try {
      const response = await apiClient.post<PluginConfig>(
        `/organizations/${orgId}/plugins`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updatePluginConfig(
    orgId: string,
    pluginName: string,
    payload: UpdatePluginConfigPayload,
  ): Promise<PluginConfig> {
    try {
      const response = await apiClient.put<PluginConfig>(
        `/organizations/${orgId}/plugins/${pluginName}`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async deletePluginConfig(orgId: string, pluginName: string): Promise<void> {
    try {
      await apiClient.delete(`/organizations/${orgId}/plugins/${pluginName}`);
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async testPluginConnection(
    orgId: string,
    pluginName: string,
    payload?: UpdatePluginConfigPayload,
  ): Promise<TestPluginConnectionResponse> {
    try {
      this.state.isLoading = true;
      this.state.error = null;

      const response = await apiClient.post<TestPluginConnectionResponse>(
        `/organizations/${orgId}/plugins/${pluginName}/test`,
        payload || {},
      );

      return response.data;
    } catch (error: any) {
      this.state.error = formatApiError(error).message;
      throw formatApiError(error);
    } finally {
      this.state.isLoading = false;
    }
  },

  async getPluginHealth(
    orgId: string,
    pluginName: string,
  ): Promise<PluginHealth> {
    try {
      const response = await apiClient.get<PluginHealth>(
        `/organizations/${orgId}/plugins/${pluginName}/health`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getPluginMetrics(
    orgId: string,
    pluginName: string,
    days?: number,
  ): Promise<PluginMetrics> {
    try {
      const params = days ? { days } : {};
      const response = await apiClient.get<PluginMetrics>(
        `/organizations/${orgId}/plugins/${pluginName}/metrics`,
        { params },
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getHealthSummary(orgId: string): Promise<PluginHealthSummary> {
    try {
      const response = await apiClient.get<PluginHealthSummary>(
        `/organizations/${orgId}/plugins/health/summary`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async enablePlugin(
    orgId: string,
    pluginName: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/organizations/${orgId}/plugins/${pluginName}/enable`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async disablePlugin(
    orgId: string,
    pluginName: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/organizations/${orgId}/plugins/${pluginName}/disable`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getCalendarPluginConfigs(
    calendarId: string,
  ): Promise<CalendarPluginConfig[]> {
    try {
      const response = await apiClient.get<CalendarPluginConfig[]>(
        `/calendars/${calendarId}/plugins`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getAvailableCalendarPlugins(calendarId: string): Promise<PluginInfo[]> {
    try {
      const response = await apiClient.get<PluginInfo[]>(
        `/calendars/${calendarId}/plugins/available`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getCalendarPluginConfig(
    calendarId: string,
    pluginName: string,
  ): Promise<CalendarPluginConfig> {
    try {
      const response = await apiClient.get<CalendarPluginConfig>(
        `/calendars/${calendarId}/plugins/${pluginName}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async createCalendarPluginConfig(
    calendarId: string,
    payload: CreateCalendarPluginConfigPayload,
  ): Promise<CalendarPluginConfig> {
    try {
      const response = await apiClient.post<CalendarPluginConfig>(
        `/calendars/${calendarId}/plugins`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateCalendarPluginConfig(
    calendarId: string,
    pluginName: string,
    payload: UpdateCalendarPluginConfigPayload,
  ): Promise<CalendarPluginConfig> {
    try {
      const response = await apiClient.put<CalendarPluginConfig>(
        `/calendars/${calendarId}/plugins/${pluginName}`,
        payload,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async deleteCalendarPluginConfig(
    calendarId: string,
    pluginName: string,
  ): Promise<void> {
    try {
      await apiClient.delete(`/calendars/${calendarId}/plugins/${pluginName}`);
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async testCalendarPluginConnection(
    calendarId: string,
    pluginName: string,
    payload?: UpdateCalendarPluginConfigPayload,
  ): Promise<TestPluginConnectionResponse> {
    try {
      const response = await apiClient.post<TestPluginConnectionResponse>(
        `/calendars/${calendarId}/plugins/${pluginName}/test`,
        payload || {},
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async enableCalendarPlugin(
    calendarId: string,
    pluginName: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/calendars/${calendarId}/plugins/${pluginName}/enable`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async disableCalendarPlugin(
    calendarId: string,
    pluginName: string,
  ): Promise<{ message: string }> {
    try {
      const response = await apiClient.post<{ message: string }>(
        `/calendars/${calendarId}/plugins/${pluginName}/disable`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getCalendarPluginSchema(
    calendarId: string,
    pluginName: string,
  ): Promise<{
    organizationSchema: PluginConfigurationSchema;
    calendarSchema: PluginConfigurationSchema;
  }> {
    try {
      const response = await apiClient.get<{
        organizationSchema: PluginConfigurationSchema;
        calendarSchema: PluginConfigurationSchema;
      }>(`/calendars/${calendarId}/plugins/${pluginName}/schema`);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getActivityLogs(
    orgId: string,
    options?: {
      pluginName?: string;
      operationType?: "create" | "update" | "delete" | "fetch";
      syncStatus?: "success" | "failure" | "warning" | "pending" | "retrying";
      limit?: number;
      offset?: number;
    },
  ): Promise<{
    logs: PluginActivityLog[];
    total: number;
    limit: number;
    offset: number;
  }> {
    try {
      const params = new URLSearchParams();
      if (options?.pluginName) params.append("pluginName", options.pluginName);
      if (options?.operationType)
        params.append("operationType", options.operationType);
      if (options?.syncStatus) params.append("syncStatus", options.syncStatus);
      if (options?.limit) params.append("limit", options.limit.toString());
      if (options?.offset) params.append("offset", options.offset.toString());

      const response = await apiClient.get<{
        logs: PluginActivityLog[];
        total: number;
        limit: number;
        offset: number;
      }>(`/organizations/${orgId}/plugins/logs/activity?${params.toString()}`);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getPluginActivityLogs(
    orgId: string,
    pluginName: string,
    options?: {
      operationType?: "create" | "update" | "delete" | "fetch";
      syncStatus?: "success" | "failure" | "warning" | "pending" | "retrying";
      limit?: number;
      offset?: number;
    },
  ): Promise<{
    logs: PluginActivityLog[];
    total: number;
    limit: number;
    offset: number;
  }> {
    try {
      const params = new URLSearchParams();
      if (options?.operationType)
        params.append("operationType", options.operationType);
      if (options?.syncStatus) params.append("syncStatus", options.syncStatus);
      if (options?.limit) params.append("limit", options.limit.toString());
      if (options?.offset) params.append("offset", options.offset.toString());

      const response = await apiClient.get<{
        logs: PluginActivityLog[];
        total: number;
        limit: number;
        offset: number;
      }>(
        `/organizations/${orgId}/plugins/${pluginName}/logs/activity?${params.toString()}`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },
};

function formatApiError(error: any): Error {
  let message = "An unexpected error occurred";

  if (error?.response?.data?.message) {
    message = error.response.data.message;
  } else if (error?.message) {
    message = error.message;
  } else if (error?.response?.status) {
    switch (error.response.status) {
      case 401:
        message = "Authentication failed. Please check your credentials.";
        break;
      case 403:
        message =
          "Access denied. You don't have permission to perform this action.";
        break;
      case 404:
        message = "Plugin or resource not found.";
        break;
      case 422:
        message = "Invalid configuration data provided.";
        break;
      case 500:
        message = "Server error occurred. Please try again later.";
        break;
      default:
        message = `Request failed with status ${error.response.status}`;
    }
  }

  return new Error(message);
}

export default PluginService;
