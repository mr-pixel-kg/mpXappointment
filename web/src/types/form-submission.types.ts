export const SubmissionStatus = {
  SUBMITTED: 'submitted',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export type SubmissionStatus = (typeof SubmissionStatus)[keyof typeof SubmissionStatus];

export interface ExtractedFields {
  startTime?: string;
  endTime?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  appointmentType?: string;
  notes?: string;
  location?: string;
  company?: string;
  title?: string;
  [key: string]: unknown;
}

export interface SubmissionMetadata {
  ip?: string;
  userAgent?: string;
  deviceType?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  locale?: string;
  timezone?: string;
  [key: string]: unknown;
}
