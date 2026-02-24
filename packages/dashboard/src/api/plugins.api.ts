import { apiClient } from './index';
import type {
  PluginListItemDto,
  PluginConfigDto,
  ConfigureOrgPluginDto,
  InstallCalendarPluginDto,
  UpdateCalendarPluginDto,
} from '@/types';

export const organizationPluginsApi = {
  getAll: async (organizationId: string): Promise<PluginListItemDto[]> => {
    const { data } = await apiClient.get<PluginListItemDto[]>(
      `/organizations/${organizationId}/plugins`,
    );
    return data;
  },

  getOne: async (organizationId: string, pluginId: string): Promise<PluginConfigDto> => {
    const { data } = await apiClient.get<PluginConfigDto>(
      `/organizations/${organizationId}/plugins/${pluginId}`,
    );
    return data;
  },

  install: async (organizationId: string, pluginId: string): Promise<PluginConfigDto> => {
    const { data } = await apiClient.post<PluginConfigDto>(
      `/organizations/${organizationId}/plugins/${pluginId}`,
    );
    return data;
  },

  update: async (
    organizationId: string,
    pluginId: string,
    dto: ConfigureOrgPluginDto,
  ): Promise<PluginConfigDto> => {
    const { data } = await apiClient.patch<PluginConfigDto>(
      `/organizations/${organizationId}/plugins/${pluginId}`,
      dto,
    );
    return data;
  },

  uninstall: async (organizationId: string, pluginId: string): Promise<void> => {
    await apiClient.delete(`/organizations/${organizationId}/plugins/${pluginId}`);
  },
};

export const calendarPluginsApi = {
  getAll: async (organizationId: string, calendarId: string): Promise<PluginListItemDto[]> => {
    const { data } = await apiClient.get<PluginListItemDto[]>(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins`,
    );
    return data;
  },

  getOne: async (
    organizationId: string,
    calendarId: string,
    pluginId: string,
    options?: { resolveSchema?: boolean },
  ): Promise<PluginConfigDto> => {
    const params = options?.resolveSchema ? { resolveSchema: 'true' } : undefined;
    const { data } = await apiClient.get<PluginConfigDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${pluginId}`,
      { params },
    );
    return data;
  },

  install: async (
    organizationId: string,
    calendarId: string,
    pluginId: string,
    dto?: InstallCalendarPluginDto,
  ): Promise<PluginConfigDto> => {
    const { data } = await apiClient.post<PluginConfigDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${pluginId}`,
      dto,
    );
    return data;
  },

  update: async (
    organizationId: string,
    calendarId: string,
    pluginId: string,
    dto: UpdateCalendarPluginDto,
  ): Promise<PluginConfigDto> => {
    const { data } = await apiClient.patch<PluginConfigDto>(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${pluginId}`,
      dto,
    );
    return data;
  },

  remove: async (organizationId: string, calendarId: string, pluginId: string): Promise<void> => {
    await apiClient.delete(
      `/organizations/${organizationId}/calendars/${calendarId}/plugins/${pluginId}`,
    );
  },
};
