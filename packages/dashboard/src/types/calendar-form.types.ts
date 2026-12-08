export interface CalendarFormFormDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  faviconUrl: string | null;
}

export interface CalendarFormResponseDto {
  id: string;
  calendarId: string;
  form: CalendarFormFormDto;
  slug: string;
  isActive: boolean;
  confirmationRequired: boolean;
  isPromoted: boolean;
  settings: Record<string, unknown> | null;
  bufferBeforeMin: number | null;
  bufferAfterMin: number | null;
  minBookingNoticeMin: number | null;
  maxAdvanceBookingDays: number | null;
  allowCancellation: boolean | null;
  cancellationCutoffMin: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttachFormDto {
  formId: string;
  slug?: string;
  isActive?: boolean;
  confirmationRequired?: boolean;
  isPromoted?: boolean;
  settings?: Record<string, unknown>;
  bufferBeforeMin?: number | null;
  bufferAfterMin?: number | null;
  minBookingNoticeMin?: number | null;
  maxAdvanceBookingDays?: number | null;
  allowCancellation?: boolean | null;
  cancellationCutoffMin?: number | null;
}

export interface UpdateCalendarFormDto {
  slug?: string;
  isActive?: boolean;
  confirmationRequired?: boolean;
  isPromoted?: boolean;
  settings?: Record<string, unknown>;
  bufferBeforeMin?: number | null;
  bufferAfterMin?: number | null;
  minBookingNoticeMin?: number | null;
  maxAdvanceBookingDays?: number | null;
  allowCancellation?: boolean | null;
  cancellationCutoffMin?: number | null;
}

export interface CalendarFormQueryDto {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface PromotedLinkResponseDto {
  id: string;
  slug: string;
  calendarSlug: string;
  organizationSlug: string;
  form: {
    name: string;
    description: string | null;
    faviconUrl: string | null;
  };
}
