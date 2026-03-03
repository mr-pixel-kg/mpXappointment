import type { ClassValue } from 'clsx';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { FormFieldType } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LAYOUT_FIELD_TYPES = [
  FormFieldType.HEADING,
  FormFieldType.PARAGRAPH,
  FormFieldType.DIVIDER,
] as const;

export function isLayoutElement(type: FormFieldType): boolean {
  return LAYOUT_FIELD_TYPES.includes(type as (typeof LAYOUT_FIELD_TYPES)[number]);
}

export function formatCalendarDate(date: { year: number; month: number; day: number }): string {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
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
