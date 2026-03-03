import type { Component } from 'vue';

function createRegistry() {
  const registry = new Map<string, Component>();
  return {
    register: (type: string, component: Component) => {
      registry.set(type, component);
    },
    resolve: (type: string) => registry.get(type),
    has: (type: string) => registry.has(type),
    getAll: () => new Map(registry),
  };
}

const {
  register: registerField,
  resolve: resolveField,
  has: hasField,
  getAll: getAllFields,
} = createRegistry();

const {
  register: registerTemplate,
  resolve: resolveTemplate,
  has: hasTemplate,
  getAll: getAllTemplates,
} = createRegistry();

export {
  registerField,
  resolveField,
  hasField,
  getAllFields,
  registerTemplate,
  resolveTemplate,
  hasTemplate,
  getAllTemplates,
};
