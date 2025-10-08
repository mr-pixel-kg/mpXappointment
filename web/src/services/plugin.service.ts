import apiClient from "./client.ts";
import { convertSchemaToForm } from "@/utils/plugin-schema-converter";

export enum PluginScope {
  ORGANIZATION = "organization",
  CALENDAR = "calendar",
  USER = "user",
}

export enum PluginCategory {
  CALENDAR_SYNC = "calendar_sync",
  COMMUNICATION = "communication",
  ANALYTICS = "analytics",
  AUTOMATION = "automation",
  PAYMENT = "payment",
  MARKETING = "marketing",
  PRODUCTIVITY = "productivity",
  SECURITY = "security",
}

export interface PluginCapabilities {
  scheduling?: boolean;
  dataStorage?: boolean;
  userInterface?: boolean;
  apiExtensions?: boolean;
  notifications?: boolean;
}

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  icon?: string;
  homepage?: string;
  repository?: string;
  license?: string;
  tags?: string[];
  capabilities: PluginCapabilities;
  supportedScopes: PluginScope[];
  requiredPermissions?: string[];
  dependencies?: Record<string, string>;
  category: PluginCategory;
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
  category: PluginCategory;
  icon?: string;
  tags?: string[];
  activations: PluginActivation[];
}

export enum ConfigInheritanceStrategy {
  MERGE = "merge",
  OVERRIDE = "override",
  INHERIT_ONLY = "inherit_only",
}

export interface PluginConfigSchema {
  type: "object" | "string" | "number" | "boolean" | "array";
  properties?: Record<string, PluginConfigSchema>;
  items?: PluginConfigSchema;
  required?: string[];
  default?: any;
  description?: string;
  enum?: any[];
  minimum?: number;
  maximum?: number;
  pattern?: string;
  sensitive?: boolean;
  inheritable?: boolean;
}

export interface PluginHierarchicalConfigSchema {
  baseConfigSchema?: PluginConfigSchema;
  scopedConfigSchema?: PluginConfigSchema;
  inheritanceStrategy?: ConfigInheritanceStrategy;
  inheritanceRules?: Record<string, ConfigInheritanceStrategy>;
}

export interface ResolvedConfig {
  config: Record<string, any>;
  hierarchy: {
    organization?: {
      baseConfig: Record<string, any>;
      localConfig: Record<string, any>;
    };
    calendar?: {
      baseConfig: Record<string, any>;
      localConfig: Record<string, any>;
    };
  };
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
  totalActive: number;
  byCategory: Record<string, number>;
}

export interface PluginStatisticsDto {
  totalPlugins: number;
  totalActivations: number;
  activationsByScope: Record<PluginScope, number>;
  activationsByCategory: Record<PluginCategory, number>;
  topPlugins: Array<{
    pluginId: string;
    activationCount: number;
  }>;
}

export interface PluginServiceState {
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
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
  inheritable?: boolean;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    options?: Array<{ value: any; label: string }>;
  };
}

export interface PluginFormSchema {
  baseFields: PluginFormField[];
  scopedFields: PluginFormField[];
  inheritanceStrategy?: ConfigInheritanceStrategy;
}

const PluginService = {
  state: {
    isLoading: false,
    error: null,
    lastUpdated: null,
  } as PluginServiceState,

  async getAvailablePlugins(orgId: string): Promise<PluginDto[]> {
    try {
      this.state.isLoading = true;
      this.state.error = null;

      const response = await apiClient.get<PluginDto[]>(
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

  async activatePluginForOrganization(
    orgId: string,
    pluginId: string,
    dto: ActivatePluginDto,
  ): Promise<ActivatePluginResponseDto> {
    try {
      const response = await apiClient.post<ActivatePluginResponseDto>(
        `/organizations/${orgId}/plugins/${pluginId}/activate`,
        dto,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async removePluginFromOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete<{
        success: boolean;
        message: string;
      }>(`/organizations/${orgId}/plugins/${pluginId}`);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateConfigForOrganization(
    orgId: string,
    pluginId: string,
    dto: UpdatePluginConfigDto,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.put<{
        success: boolean;
        message: string;
      }>(`/organizations/${orgId}/plugins/${pluginId}/config`, dto);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async checkHealthForOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<PluginHealthDto> {
    try {
      const response = await apiClient.get<PluginHealthDto>(
        `/organizations/${orgId}/plugins/${pluginId}/health`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getOrganizationUsage(orgId: string): Promise<OrganizationUsageDto> {
    try {
      const response = await apiClient.get<OrganizationUsageDto>(
        `/organizations/${orgId}/plugins/usage`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getConfigHierarchyForOrganization(
    orgId: string,
    pluginId: string,
  ): Promise<ResolvedConfig> {
    try {
      const response = await apiClient.get<ResolvedConfig>(
        `/organizations/${orgId}/plugins/${pluginId}/config/hierarchy`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getPluginSchema(
    orgId: string,
    pluginId: string,
  ): Promise<PluginFormSchema> {
    try {
      const response = await apiClient.get<PluginHierarchicalConfigSchema>(
        `/organizations/${orgId}/plugins/${pluginId}/schema`,
      );
      return convertSchemaToForm(response.data);
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async activatePluginForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
    dto: ActivatePluginDto,
  ): Promise<ActivatePluginResponseDto> {
    try {
      const response = await apiClient.post<ActivatePluginResponseDto>(
        `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/activate`,
        dto,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async removePluginFromCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete<{
        success: boolean;
        message: string;
      }>(`/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}`);
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async updateConfigForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
    dto: UpdatePluginConfigDto,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.put<{
        success: boolean;
        message: string;
      }>(
        `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/config`,
        dto,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async checkHealthForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<PluginHealthDto> {
    try {
      const response = await apiClient.get<PluginHealthDto>(
        `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/health`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getConfigHierarchyForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<ResolvedConfig> {
    try {
      const response = await apiClient.get<ResolvedConfig>(
        `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/config/hierarchy`,
      );
      return response.data;
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getPluginSchemaForCalendar(
    orgId: string,
    calendarId: string,
    pluginId: string,
  ): Promise<PluginFormSchema & { inheritedConfig?: Record<string, any> }> {
    try {
      const response = await apiClient.get<
        PluginHierarchicalConfigSchema & {
          inheritedConfig?: Record<string, any>;
        }
      >(
        `/organizations/${orgId}/calendars/${calendarId}/plugins/${pluginId}/schema`,
      );
      return {
        ...convertSchemaToForm(response.data),
        inheritedConfig: response.data.inheritedConfig,
      };
    } catch (error: any) {
      throw formatApiError(error);
    }
  },

  async getPluginStatistics(): Promise<PluginStatisticsDto> {
    try {
      const response =
        await apiClient.get<PluginStatisticsDto>(`/plugins/statistics`);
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
