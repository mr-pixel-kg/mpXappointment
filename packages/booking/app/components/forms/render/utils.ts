import { FormFieldType } from '~/types';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LAYOUT_FIELD_TYPES = [
  FormFieldType.HEADING,
  FormFieldType.PARAGRAPH,
  FormFieldType.DIVIDER,
] as const;

export function isLayoutElement(type: FormFieldType): boolean {
  return LAYOUT_FIELD_TYPES.includes(type as (typeof LAYOUT_FIELD_TYPES)[number]);
}

export function getGridClass(columns: number): string {
  switch (columns) {
    case 2:
      return 'grid-cols-2';
    case 3:
      return 'grid-cols-3';
    case 4:
      return 'grid-cols-4';
    default:
      return 'grid-cols-1';
  }
}
