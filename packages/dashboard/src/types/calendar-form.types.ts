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
  settings: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttachFormDto {
  formId: string;
  slug?: string;
  isActive?: boolean;
  confirmationRequired?: boolean;
  settings?: Record<string, unknown>;
}

export interface UpdateCalendarFormDto {
  slug?: string;
  isActive?: boolean;
  confirmationRequired?: boolean;
  settings?: Record<string, unknown>;
}

export interface CalendarFormQueryDto {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}
