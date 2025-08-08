import { Injectable } from '@nestjs/common';

export interface ExtractedUser {
  firstName?: string;
  lastName?: string;
  fullName: string;
  email?: string;
}

export interface ExtractedAttendee {
  email: string;
  name: string;
  type: 'required' | 'optional' | 'resource';
}

@Injectable()
export class FormDataUtil {
  private static readonly EMAIL_REGEX = /@/;
  private static readonly VALID_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  private static readonly DEFAULT_USER_NAME = 'User';

  extractUser(formStepsData: Record<string, any>): ExtractedUser {
    let firstName = '';
    let lastName = '';
    let fullName = '';
    let email = '';

    this.searchInData(formStepsData, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (typeof value === 'string' && value.trim()) {
        if (
          lowerKey.includes('fullname') ||
          lowerKey.includes('full_name') ||
          lowerKey === 'name'
        ) {
          fullName = value.trim();
        } else if (
          lowerKey.includes('firstname') ||
          lowerKey.includes('first_name')
        ) {
          firstName = value.trim();
        } else if (
          lowerKey.includes('lastname') ||
          lowerKey.includes('last_name')
        ) {
          lastName = value.trim();
        } else if (lowerKey.includes('email') && this.isValidEmail(value)) {
          email = value.trim().toLowerCase();
        }
      }
    });

    const displayName =
      fullName ||
      (firstName || lastName
        ? `${firstName} ${lastName}`.trim()
        : FormDataUtil.DEFAULT_USER_NAME);

    return {
      firstName: firstName || undefined,
      lastName: lastName || undefined,
      fullName: displayName,
      email: email || undefined,
    };
  }

  extractEmail(formStepsData: Record<string, any>): string | null {
    let email: string | null = null;

    this.searchInData(formStepsData, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        this.isValidEmail(value)
      ) {
        email = value.trim().toLowerCase();
      }
    });

    return email;
  }

  extractLocation(formStepsData: Record<string, any>): string | undefined {
    let location: string | undefined;

    this.searchInData(formStepsData, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        (lowerKey.includes('location') ||
          lowerKey.includes('address') ||
          lowerKey.includes('venue') ||
          lowerKey.includes('place')) &&
        typeof value === 'string' &&
        value.trim()
      ) {
        location = value.trim();
      }
    });

    return location;
  }

  extractAttendees(formStepsData: Record<string, any>): ExtractedAttendee[] {
    const attendees: ExtractedAttendee[] = [];
    const user = this.extractUser(formStepsData);

    this.searchInData(formStepsData, (key, value, parentName) => {
      const lowerKey = key.toLowerCase();
      if (
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        FormDataUtil.EMAIL_REGEX.test(value)
      ) {
        attendees.push({
          email: value.trim(),
          name: parentName || user.fullName,
          type: 'required',
        });
      }
    });

    return attendees;
  }

  extractOrganizerEmail(formStepsData: Record<string, any>): string {
    let organizerEmail: string | null = null;

    this.searchInData(formStepsData, (key, value) => {
      const lowerKey = key.toLowerCase();
      if (
        (lowerKey.includes('organizer') || lowerKey.includes('contact')) &&
        lowerKey.includes('email') &&
        typeof value === 'string' &&
        FormDataUtil.EMAIL_REGEX.test(value)
      ) {
        organizerEmail = value.trim();
      }
    });

    return organizerEmail || this.extractEmail(formStepsData) || '';
  }

  generateAppointmentTitle(
    formStepsData: Record<string, any>,
    calendarName: string,
  ): string {
    const user = this.extractUser(formStepsData);
    return `${calendarName} - ${user.fullName}`;
  }

  generateAppointmentDescription(formStepsData: Record<string, any>): string {
    if (!formStepsData || Object.keys(formStepsData).length === 0) {
      return 'No additional details provided.';
    }

    let description = 'Appointment Details:\n\n';
    this.buildDescription(formStepsData, '', (text) => (description += text));
    return description;
  }

  private searchInData(
    data: any,
    callback: (key: string, value: any, parentName?: string) => void,
    currentName?: string,
  ): void {
    if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
      for (const [key, value] of Object.entries(data)) {
        if (key.toLowerCase().includes('name') && typeof value === 'string') {
          currentName = value;
        }
        callback(key, value, currentName);
        if (typeof value === 'object') {
          this.searchInData(value, callback, currentName);
        }
      }
    }
  }

  private buildDescription(
    data: any,
    prefix: string,
    append: (text: string) => void,
  ): void {
    if (typeof data === 'object' && data !== null) {
      for (const [key, value] of Object.entries(data)) {
        if (value === null || value === undefined || value === '') continue;

        const label = key
          .replace(/([A-Z])/g, ' $1')
          .replace(/^./, (str) => str.toUpperCase())
          .trim();

        if (typeof value === 'object') {
          if (Array.isArray(value)) {
            const items = value
              .filter(
                (item) => item !== null && item !== undefined && item !== '',
              )
              .map((item) =>
                typeof item === 'object' ? JSON.stringify(item) : String(item),
              );
            if (items.length > 0) {
              append(`${prefix}${label}: ${items.join(', ')}\n`);
            }
          } else {
            append(`${prefix}${label}:\n`);
            this.buildDescription(value, prefix + '  ', append);
          }
        } else {
          append(`${prefix}${label}: ${value}\n`);
        }
      }
    }
  }

  private isValidEmail(email: string): boolean {
    return (
      typeof email === 'string' &&
      email.trim().length > 0 &&
      FormDataUtil.VALID_EMAIL_REGEX.test(email.trim().toLowerCase())
    );
  }
}
