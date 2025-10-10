import apiClient from "./client.ts";

export enum PluginScope {
  ORGANIZATION = "organization",
  CALENDAR = "calendar",
  USER = "user",
}

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  tags?: string[];
  beta?: boolean;
}

export interface PluginActivation {
  id: string;
  scope: PluginScope;
  calendarId?: string;
  enabled: boolean;
  activatedAt: Date;
}

export interface PluginDto {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  icon?: string;
  tags?: string[];
  features?: string[];
  logoUrl?: string;
  activations: PluginActivation[];
}

export interface PluginConfigFieldSchema {
  type: "string" | "number" | "boolean" | "array" | "object";
  description?: string;
  required?: boolean;
  default?: any;
  enum?: any[];
  minimum?: number;
  maximum?: number;
  pattern?: string;
  sensitive?: boolean;
  items?: PluginConfigFieldSchema;
  fields?: Record<string, PluginConfigFieldSchema>;
}

export type PluginConfigSchema = Record<string, PluginConfigFieldSchema>;

export interface PluginSharedConfigSchema {
  schema: PluginConfigSchema;
}

export interface PluginScopeConfigSchemas {
  organization?: PluginConfigSchema;
  calendar?: PluginConfigSchema;
}

export interface PluginConfigurationSchema {
  shared?: PluginSharedConfigSchema;
  scopes?: PluginScopeConfigSchemas;
}

export interface ResolvedConfig {
  config: Record<string, any>;
  sources: Record<string, string>;
}

export interface ActivatePluginDto {
  calendarId?: string;
  baseConfig?: Record<string, any>;
  localConfig?: Record<string, any>;
}

export interface UpdatePluginConfigDto {
  baseConfig?: Record<string, any>;
  localConfig?: Record<string, any>;
}

export interface ActivatePluginResponseDto {
  success: boolean;
  activationId: string;
  message: string;
}

export interface PluginHealthDto {
  healthy: boolean;
  message?: string;
}

export interface OrganizationUsageDto {
  totalRegistered: number;
  totalActive: number;
}

export interface PluginFormField {
  key: string;
  label: string;
  type:
    | "text"
    | "password"
    | "email"
    | "url"
    | "number"
    | "boolean"
    | "select"
    | "multiselect";
  description?: string;
  required: boolean;
  defaultValue?: any;
  placeholder?: string;
  sensitive?: boolean;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    options?: Array<{ value: any; label: string }>;
  };
}

const PluginService = {
  async getAvailablePlugins(orgId: string): Promise<PluginDto[]> {
    const response = await apiClient.get<PluginDto[]>(
      `/organizations/${orgId}/plugins/available`,
    );
    return response.data;
  },

  async getPluginSchema(pluginId: string): Promise<PluginConfigurationSchema> {
    const response = await apiClient.get<PluginConfigurationSchema>(
      `/plugins/${pluginId}/schema`,
    );
    return response.data;
  },

  async activatePluginForOrganization(
    orgId: string,
    pluginId: string,
    dto: ActivatePluginDto,
  ): Promise<ActivatePluginResponseDto> {
    const response = await apiClient.post<ActivatePluginResponseDto>(
      `/organizations/${orgId}/plugins/${pluginId}/activate`,
      dto,
    );
    return response.data;
  },

  async removePluginFromOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete<{
      success: boolean;
      message: string;
    }>(`/organizations/${orgId}/plugins/${pluginId}`);
    return response.data;
  },

  async updateConfigForOrganization(
    orgId: string,
    pluginId: string,
    dto: UpdatePluginConfigDto,
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.put<{
      success: boolean;
      message: string;
    }>(`/organizations/${orgId}/plugins/${pluginId}/config`, dto);
    return response.data;
  },

  async checkHealthForOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<PluginHealthDto> {
    const response = await apiClient.get<PluginHealthDto>(
      `/organizations/${orgId}/plugins/${pluginId}/health`,
    );
    return response.data;
  },

  async getOrganizationUsage(orgId: string): Promise<OrganizationUsageDto> {
    const response = await apiClient.get<OrganizationUsageDto>(
      `/organizations/${orgId}/plugins/usage`,
    );
    return response.data;
  },

  async getResolvedConfigForOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<ResolvedConfig> {
    const response = await apiClient.get<ResolvedConfig>(
      `/organizations/${orgId}/plugins/${pluginId}/config/resolved`,
    );
    return response.data;
  },

  async activatePluginForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
    dto: ActivatePluginDto,
  ): Promise<ActivatePluginResponseDto> {
    const response = await apiClient.post<ActivatePluginResponseDto>(
      `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/activate`,
      dto,
    );
    return response.data;
  },

  async removePluginFromCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.delete<{
      success: boolean;
      message: string;
    }>(`/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}`);
    return response.data;
  },

  async updateConfigForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
    dto: UpdatePluginConfigDto,
  ): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.put<{
      success: boolean;
      message: string;
    }>(
      `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/config`,
      dto,
    );
    return response.data;
  },

  async checkHealthForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<PluginHealthDto> {
    const response = await apiClient.get<PluginHealthDto>(
      `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/health`,
    );
    return response.data;
  },

  async getResolvedConfigForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<ResolvedConfig> {
    const response = await apiClient.get<ResolvedConfig>(
      `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/config/resolved`,
    );
    return response.data;
  },
};

export default PluginService;
