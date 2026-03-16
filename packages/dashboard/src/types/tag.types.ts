export const TagScope = {
  CALENDAR: 'calendar',
  FORM: 'form',
} as const;

export type TagScope = (typeof TagScope)[keyof typeof TagScope];

export interface TagResponseDto {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  scope: TagScope | null;
  isGroup: boolean;
  organizationId: string;
  calendarCount?: number;
  formCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateTagItemDto {
  id?: string;
  name: string;
  description?: string | null;
  color?: string | null;
  scope?: TagScope | null;
  isGroup?: boolean;
}

export interface UpdateTagsDto {
  tags: UpdateTagItemDto[];
}

export interface TagQueryDto {
  scope?: TagScope;
  isGroup?: boolean;
  search?: string;
}
