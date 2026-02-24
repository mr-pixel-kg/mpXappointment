export const BULK_MAX_CSV_SIZE = 10 * 1024 * 1024;
export const BULK_MAX_ZIP_SIZE = 50 * 1024 * 1024;
export const BULK_MAX_ROWS = 1000;

export const BULK_ALLOWED_CSV_MIMES = [
  'text/csv',
  'text/plain',
  'application/csv',
  'application/vnd.ms-excel',
];

export const BULK_ALLOWED_ZIP_MIMES = ['application/zip', 'application/x-zip-compressed'];

export const BULK_ALLOWED_MIMES = [...BULK_ALLOWED_CSV_MIMES, ...BULK_ALLOWED_ZIP_MIMES];

export const BULK_CSV_FILENAMES = {
  invitations: 'invitations.csv',
  calendars: 'calendars.csv',
  forms: 'forms.csv',
  calendarForms: 'calendar-forms.csv',
  members: 'members.csv',
} as const;

export const BULK_EXPORT_PREFIX = 'mpxappointment';

export const BULK_MEDIA_DIR = 'media';

export function mediaPath(resourceType: string, category: string, id: string, ext: string): string {
  return `${BULK_MEDIA_DIR}/${resourceType}/${category}/${id}.${ext}`;
}

export const BULK_MANIFEST_FILENAME = 'manifest.json';

export function formatExportTimestamp(date: Date = new Date()): string {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}
