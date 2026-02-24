import { FormVisibility } from '../../common/enums/form-visibility.enum';
import type { Form } from '../../modules/forms/entities/form.entity';
import { createMockOrganization } from './organization.factory';

let formIdCounter = 0;

export const resetFormFactory = () => {
  formIdCounter = 0;
};

export const createMockForm = (overrides: Partial<Form> = {}): Form => {
  const id = overrides.id ?? `form-${++formIdCounter}`;
  const now = new Date();

  return {
    id,
    name: overrides.name ?? `Test Form ${formIdCounter}`,
    slug: overrides.slug ?? `test-form-${formIdCounter}`,
    description: 'description' in overrides ? overrides.description : null,
    browserTitle: 'browserTitle' in overrides ? overrides.browserTitle : null,
    favicon: overrides.favicon ?? null,
    stepper: overrides.stepper ?? true,
    color: overrides.color ?? null,
    visibility: overrides.visibility ?? FormVisibility.PRIVATE,
    isActive: overrides.isActive ?? true,
    schema: 'schema' in overrides ? overrides.schema : null,
    organization: overrides.organization ?? createMockOrganization(),
    members: overrides.members ?? [],
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as Form;
};
