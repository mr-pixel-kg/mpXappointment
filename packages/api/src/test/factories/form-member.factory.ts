import { FormRole } from '../../common/enums/form-role.enum';
import type { FormMember } from '../../modules/forms/entities/form-member.entity';
import { createMockForm } from './form.factory';
import { createMockUser } from './user.factory';

let formMemberIdCounter = 0;

export const resetFormMemberFactory = () => {
  formMemberIdCounter = 0;
};

export const createMockFormMember = (overrides: Partial<FormMember> = {}): FormMember => {
  const id = overrides.id ?? `form-member-${++formMemberIdCounter}`;
  const now = new Date();

  return {
    id,
    form: overrides.form ?? createMockForm(),
    user: overrides.user ?? createMockUser(),
    role: overrides.role ?? FormRole.VIEWER,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as FormMember;
};

export const createOwnerFormMember = (overrides: Partial<FormMember> = {}): FormMember => {
  return createMockFormMember({
    role: FormRole.OWNER,
    ...overrides,
  });
};
