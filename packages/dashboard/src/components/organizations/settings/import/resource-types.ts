import type { BulkResourceType } from '@/types';

export const RESOURCE_TYPES: BulkResourceType[] = [
  'calendars',
  'forms',
  'calendar-forms',
  'members',
  'invitations',
];

export function resourceTypeLabelKey(type: BulkResourceType): string {
  return `bulk.import.resourceTypes.${type === 'calendar-forms' ? 'calendarForms' : type}`;
}
