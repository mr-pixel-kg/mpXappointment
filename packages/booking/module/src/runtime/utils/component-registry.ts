import type { Component } from 'vue';
import { consola } from 'consola';
import type { FormFieldType, TemplateStepType } from '../types';

const logger = consola.withTag('booking:components');

type FieldKey = FormFieldType | (string & {});
type TemplateKey = TemplateStepType | (string & {});

function createRegistry<K extends string>() {
  const defaults = new Map<K, Component>();
  const overrides = new Map<K, Component>();
  let dirty = false;

  return {
    register(type: K, component: Component) {
      if (defaults.has(type)) {
        if (defaults.get(type) === component) return;
        overrides.set(type, component);
      } else {
        defaults.set(type, component);
      }
      dirty = true;
    },
    clearOverrides: () => overrides.clear(),
    isDirty: () => dirty,
    resetDirty() {
      dirty = false;
    },
    resolve: (type: K) => overrides.get(type) ?? defaults.get(type),
    has: (type: K) => overrides.has(type) || defaults.has(type),
    getAll: () => {
      const merged = new Map(defaults);
      for (const [k, v] of overrides) merged.set(k, v);
      return merged;
    },
    getDefaults: () => new Map(defaults),
    getOverrides: () => new Map(overrides),
  };
}

const fieldRegistry = createRegistry<FieldKey>();
const templateRegistry = createRegistry<TemplateKey>();

export const registerField = fieldRegistry.register;
export const resolveField = fieldRegistry.resolve;
export const hasField = fieldRegistry.has;
export const getAllFields = fieldRegistry.getAll;
export const getFieldOverrides = fieldRegistry.getOverrides;
export const clearFieldOverrides = fieldRegistry.clearOverrides;

export const registerTemplate = templateRegistry.register;
export const resolveTemplate = templateRegistry.resolve;
export const hasTemplate = templateRegistry.has;
export const getAllTemplates = templateRegistry.getAll;
export const getTemplateOverrides = templateRegistry.getOverrides;
export const clearTemplateOverrides = templateRegistry.clearOverrides;

export function logRegistrySummary(phase: 'defaults' | 'overrides') {
  if (!import.meta.dev) return;

  const fieldsDirty = fieldRegistry.isDirty();
  const templatesDirty = templateRegistry.isDirty();

  if (!fieldsDirty && !templatesDirty) return;

  fieldRegistry.resetDirty();
  templateRegistry.resetDirty();

  if (phase === 'defaults') {
    const fieldCount = fieldRegistry.getDefaults().size;
    const templateCount = templateRegistry.getDefaults().size;
    logger.info(`Registered ${fieldCount} built-in fields, ${templateCount} built-in templates`);
    return;
  }

  const fieldOverrides = fieldRegistry.getOverrides();
  const templateOverrides = templateRegistry.getOverrides();

  if (fieldOverrides.size === 0 && templateOverrides.size === 0) {
    logger.info('No consumer overrides');
    return;
  }

  if (fieldOverrides.size > 0) {
    const names = [...fieldOverrides.keys()].join(', ');
    logger.info(`Consumer overrides: ${fieldOverrides.size} field(s) → ${names}`);
  }
  if (templateOverrides.size > 0) {
    const names = [...templateOverrides.keys()].join(', ');
    logger.info(`Consumer overrides: ${templateOverrides.size} template(s) → ${names}`);
  }
}

export function warnUnresolved(kind: 'field' | 'template', type: string, fallback?: string) {
  if (!import.meta.dev) return;
  const msg = fallback
    ? `Unknown ${kind} "${type}" — falling back to "${fallback}"`
    : `Unknown ${kind} "${type}" — no fallback available`;
  logger.warn(msg);
}
