import { buildAttendeeInfo, formatAttendeeAddress } from './attendee-info';

describe('buildAttendeeInfo', () => {
  it('copies contact fields from extracted fields', () => {
    expect(
      buildAttendeeInfo({
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
        phone: '+49 123',
        salutation: 'Ms',
        company: 'Acme',
        jobTitle: 'CTO',
        website: 'acme.test',
        street: 'Main Street 1',
        postalCode: '10115',
        city: 'Berlin',
        country: 'Germany',
        notes: 'not an attendee field',
        startTime: '2025-01-01T10:00:00Z',
      }),
    ).toEqual({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '+49 123',
      salutation: 'Ms',
      company: 'Acme',
      jobTitle: 'CTO',
      website: 'acme.test',
      street: 'Main Street 1',
      postalCode: '10115',
      city: 'Berlin',
      country: 'Germany',
    });
  });

  it('skips empty and non-string values', () => {
    expect(
      buildAttendeeInfo({
        email: 'jane@example.com',
        company: '  ',
        city: 42 as unknown as string,
      }),
    ).toEqual({ email: 'jane@example.com' });
  });

  it('returns an empty object without extracted fields', () => {
    expect(buildAttendeeInfo(null)).toEqual({});
  });
});

describe('formatAttendeeAddress', () => {
  it('joins the address parts', () => {
    expect(
      formatAttendeeAddress({
        street: 'Main Street 1',
        postalCode: '10115',
        city: 'Berlin',
        country: 'Germany',
      }),
    ).toBe('Main Street 1, 10115 Berlin, Germany');
  });

  it('omits missing parts', () => {
    expect(formatAttendeeAddress({ city: 'Berlin' })).toBe('Berlin');
    expect(formatAttendeeAddress(undefined)).toBe('');
  });
});
