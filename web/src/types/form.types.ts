import type { PaginationQueryDto, SortOrder } from './api.types';
import type { User } from './user.types';

export const FormRole = {
  OWNER: 'owner',
  EDITOR: 'editor',
  VIEWER: 'viewer',
} as const;

export type FormRole = (typeof FormRole)[keyof typeof FormRole];

export const FormVisibility = {
  PRIVATE: 'private',
  ORGANIZATION: 'organization',
} as const;

export type FormVisibility = (typeof FormVisibility)[keyof typeof FormVisibility];

export interface FormMemberPreview {
  id: string;
  role: FormRole;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar?: { url: string } | null;
  };
}

export interface FormResponseDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  visibility: FormVisibility;
  isActive: boolean;
  organizationId: string;
  role: FormRole | null;
  members?: FormMemberPreview[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateFormDto {
  name: string;
  slug?: string;
  description?: string;
  visibility?: FormVisibility;
  isActive?: boolean;
}

export interface UpdateFormDto {
  name?: string;
  slug?: string;
  description?: string;
  visibility?: FormVisibility;
  isActive?: boolean;
}

export const FormSortField = {
  NAME: 'name',
  CREATED_AT: 'created_at',
  UPDATED_AT: 'updated_at',
} as const;

export type FormSortField = (typeof FormSortField)[keyof typeof FormSortField];

export interface FormQueryDto extends PaginationQueryDto {
  sort?: FormSortField;
  order?: SortOrder;
  visibility?: FormVisibility;
  isActive?: boolean;
  role?: FormRole;
}

export interface FormMemberResponseDto {
  id: string;
  formId: string;
  user: User;
  role: FormRole;
  createdAt: string;
  updatedAt: string;
}

export interface AddFormMemberDto {
  userId: string;
  role?: FormRole;
}

export interface UpdateFormMemberDto {
  role: FormRole;
}

export const FormMemberSortField = {
  ROLE: 'role',
  NAME: 'name',
  CREATED_AT: 'created_at',
} as const;

export type FormMemberSortField = (typeof FormMemberSortField)[keyof typeof FormMemberSortField];

export interface FormMemberQueryDto extends PaginationQueryDto {
  sort?: FormMemberSortField;
  order?: SortOrder;
}
