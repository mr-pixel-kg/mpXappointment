import { Type } from '@nestjs/common';

export enum PluginLifecycle {
  BEFORE_ACTIVATE = 'before_activate',
  AFTER_ACTIVATE = 'after_activate',
  BEFORE_DEACTIVATE = 'before_deactivate',
  AFTER_DEACTIVATE = 'after_deactivate',
  CONFIG_UPDATED = 'config_updated',
}

export enum PluginScope {
  ORGANIZATION = 'organization',
  CALENDAR = 'calendar',
  USER = 'user',
}

export enum PluginEventType {
  APPOINTMENT_CREATED = 'appointment.created',
  APPOINTMENT_UPDATED = 'appointment.updated',
  APPOINTMENT_DELETED = 'appointment.deleted',
  APPOINTMENT_REMINDER = 'appointment.reminder',
  CALENDAR_CREATED = 'calendar.created',
  CALENDAR_UPDATED = 'calendar.updated',
  CALENDAR_DELETED = 'calendar.deleted',
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
}

export interface PluginCapabilities {
  scheduling?: boolean;
  dataStorage?: boolean;
  userInterface?: boolean;
  apiExtensions?: boolean;
  notifications?: boolean;
}

export enum PluginCategory {
  CALENDAR_SYNC = 'calendar_sync',
  COMMUNICATION = 'communication',
  ANALYTICS = 'analytics',
  AUTOMATION = 'automation',
  PAYMENT = 'payment',
  MARKETING = 'marketing',
  PRODUCTIVITY = 'productivity',
  SECURITY = 'security',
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

export interface PluginConfigSchema {
  type: 'object' | 'string' | 'number' | 'boolean' | 'array';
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

export enum ConfigInheritanceStrategy {
  MERGE = 'merge',
  OVERRIDE = 'override',
  INHERIT_ONLY = 'inherit_only',
}

export interface PluginHierarchicalConfigSchema {
  baseConfigSchema?: PluginConfigSchema;

  scopedConfigSchema?: PluginConfigSchema;

  inheritanceStrategy?: ConfigInheritanceStrategy;

  inheritanceRules?: Record<string, ConfigInheritanceStrategy>;
}

export interface PluginStorage {
  get<T = any>(key: string): Promise<T | null>;
  set<T = any>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  keys(pattern?: string): Promise<string[]>;
}

export interface PluginLogger {
  debug(message: string, context?: any): void;
  info(message: string, context?: any): void;
  warn(message: string, context?: any): void;
  error(message: string, error?: Error, context?: any): void;
}

export interface PluginEventBus {
  emit(event: string, data: any): void;
  on(event: string, handler: (data: any) => void | Promise<void>): void;
  off(event: string, handler: (data: any) => void | Promise<void>): void;
}

export interface PluginContext {
  organizationId?: string;
  calendarId?: string;
  userId?: string;
  scope: PluginScope;
  config: Record<string, any>;
  storage: PluginStorage;
  logger: PluginLogger;
  eventBus: PluginEventBus;
}

export interface Plugin {
  hierarchicalConfigSchema?: PluginHierarchicalConfigSchema;

  onActivate?(context: PluginContext): Promise<void>;
  onDeactivate?(context: PluginContext): Promise<void>;
  onConfigUpdate?(
    context: PluginContext,
    oldConfig: Record<string, any>,
  ): Promise<void>;

  onEvent?(event: string, data: any, context: PluginContext): Promise<void>;

  healthCheck?(context: PluginContext): Promise<{
    healthy: boolean;
    message?: string;
  }>;

  validateConfig?(config: Record<string, any>): Promise<{
    valid: boolean;
    errors?: string[];
  }>;

  validateBaseConfig?(config: Record<string, any>): Promise<{
    valid: boolean;
    errors?: string[];
  }>;

  validateScopedConfig?(config: Record<string, any>): Promise<{
    valid: boolean;
    errors?: string[];
  }>;

  checkRequirements?(context: PluginContext): Promise<{
    met: boolean;
    missing?: string[];
  }>;
}

export function PluginDecorator(metadata: PluginMetadata) {
  return function <T extends Type<Plugin>>(target: T): T {
    Reflect.defineMetadata('plugin:metadata', metadata, target);
    return target;
  };
}

export function OnPluginEvent(event: PluginEventType | string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const events =
      Reflect.getMetadata('plugin:events', target.constructor) || [];
    events.push({ event, method: propertyKey });
    Reflect.defineMetadata('plugin:events', events, target.constructor);
    return descriptor;
  };
}

export function Scheduled(cronExpression: string) {
  return function (
    target: any,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const jobs =
      Reflect.getMetadata('plugin:scheduled', target.constructor) || [];
    jobs.push({ cron: cronExpression, method: propertyKey });
    Reflect.defineMetadata('plugin:scheduled', jobs, target.constructor);
    return descriptor;
  };
}

export interface RegisteredPlugin {
  metadata: PluginMetadata;
  instance: Plugin;
  class: Type<Plugin>;
}
