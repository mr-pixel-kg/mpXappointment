import type { ExtractedFields } from '../../forms/entities/form-submission.entity';
import type { AttendeeInfo } from '../entities/appointment.entity';

const ATTENDEE_INFO_KEYS = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'salutation',
  'company',
  'jobTitle',
  'website',
  'street',
  'postalCode',
  'city',
  'country',
] as const satisfies readonly (keyof AttendeeInfo)[];

export function buildAttendeeInfo(extracted: ExtractedFields | null | undefined): AttendeeInfo {
  const info: AttendeeInfo = {};
  if (!extracted) return info;

  for (const key of ATTENDEE_INFO_KEYS) {
    const value = extracted[key];
    if (typeof value === 'string' && value.trim() !== '') {
      info[key] = value.trim();
    }
  }

  return info;
}

type AddressParts = Pick<ExtractedFields, 'street' | 'postalCode' | 'city' | 'country'>;

function part(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function formatAttendeeAddress(fields: AddressParts | null | undefined): string {
  if (!fields) return '';
  const cityLine = [part(fields.postalCode), part(fields.city)].filter(Boolean).join(' ');
  return [part(fields.street), cityLine, part(fields.country)].filter(Boolean).join(', ');
}
