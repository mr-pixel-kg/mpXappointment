import type { Component } from 'vue';
import type { FormFieldType, TemplateStepType } from '../types';
import {
  registerField,
  registerTemplate,
  logRegistrySummary,
  clearFieldOverrides,
  clearTemplateOverrides,
} from './component-registry';

export interface BookingPluginOptions {
  fields?: Partial<Record<FormFieldType, Component>>;
  templates?: Partial<Record<TemplateStepType, Component>>;
}

export function registerBookingOverrides(options: BookingPluginOptions) {
  clearFieldOverrides();
  clearTemplateOverrides();

  if (options.fields) {
    for (const [type, component] of Object.entries(options.fields)) {
      if (component) registerField(type, component);
    }
  }
  if (options.templates) {
    for (const [type, component] of Object.entries(options.templates)) {
      if (component) registerTemplate(type, component);
    }
  }

  logRegistrySummary('overrides');
}
