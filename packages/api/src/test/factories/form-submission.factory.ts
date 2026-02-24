import { SubmissionStatus } from '../../modules/forms/enums/submission-status.enum';
import type { FormSubmission } from '../../modules/forms/entities/form-submission.entity';
import { createMockCalendarForm } from './calendar-form.factory';

let formSubmissionIdCounter = 0;

export const resetFormSubmissionFactory = () => {
  formSubmissionIdCounter = 0;
};

export const createMockFormSubmission = (
  overrides: Partial<FormSubmission> = {},
): FormSubmission => {
  const id = overrides.id ?? `submission-${++formSubmissionIdCounter}`;
  const now = new Date();

  return {
    id,
    calendarForm: overrides.calendarForm ?? createMockCalendarForm(),
    data: overrides.data ?? {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@example.com',
    },
    extractedFields:
      'extractedFields' in overrides
        ? overrides.extractedFields
        : {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            startTime: new Date(Date.now() + 86400000).toISOString(),
            endTime: new Date(Date.now() + 90000000).toISOString(),
          },
    metadata:
      'metadata' in overrides
        ? overrides.metadata
        : {
            ip: '127.0.0.1',
            userAgent: 'Test Agent',
          },
    status: overrides.status ?? SubmissionStatus.SUBMITTED,
    submittedAt: 'submittedAt' in overrides ? overrides.submittedAt : now,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  } as FormSubmission;
};
