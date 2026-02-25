import type { PluginContext } from './plugin-context.interface';

export interface TemplateVariable {
  key: string;
  label: string;
  group?: string;
}

export interface ConfigFieldOption {
  value: string;
  label: string;
  description?: string;
}

export interface DynamicOptionsConfig {
  type: string;
  dependsOn?: string[];
}

export interface OAuthFieldStatus {
  connected: boolean;
  email?: string;
  connectedAt?: string;
}

export interface ConfigField {
  type:
    | 'string'
    | 'number'
    | 'boolean'
    | 'object'
    | 'array'
    | 'enum'
    | 'oauth'
    | 'textarea'
    | 'checkbox'
    | 'radio'
    | 'slider'
    | 'stepper'
    | 'url'
    | 'template';
  label?: string;
  required?: boolean;
  secret?: boolean;
  description?: string;
  default?: unknown;
  inheritsFrom?: string;
  options?: ConfigFieldOption[];
  dynamicOptions?: DynamicOptionsConfig;
  allowCustomValue?: boolean;
  oauthProvider?: string;
  oauthStatus?: OAuthFieldStatus;
  group?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  rows?: number;
  suffix?: string;
  hidden?: boolean;
  visibleWhen?: Record<string, unknown>;
  variables?: TemplateVariable[];
}

export interface IDynamicOptionsProvider {
  getDynamicOptions(optionType: string, context: PluginContext): Promise<ConfigFieldOption[]>;
  getSupportedOptionTypes(): string[];
}

export interface IOAuthStatusProvider {
  getOAuthStatus(context: PluginContext, provider: string): Promise<OAuthFieldStatus>;
}
