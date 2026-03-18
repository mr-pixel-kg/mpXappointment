export interface FieldOverride {
  fieldId: string;
  isLocked: boolean;
  value?: unknown;
}

export interface BookingLinkPresetCalendarFormDto {
  id: string;
  slug: string;
}

export interface BookingLinkPresetCreatedByDto {
  id: string;
  email: string;
}

export interface BookingLinkPresetResponseDto {
  id: string;
  calendarForm: BookingLinkPresetCalendarFormDto;
  token: string;
  label: string;
  description: string | null;
  payload: FieldOverride[];
  expiresAt: Date | null;
  maxUses: number | null;
  useCount: number;
  isRevoked: boolean;
  revokedAt: Date | null;
  lastUsedAt: Date | null;
  createdBy: BookingLinkPresetCreatedByDto | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateBookingLinkPresetDto {
  label: string;
  description?: string;
  payload: FieldOverride[];
  expiresAt?: string;
  maxUses?: number;
  metadata?: Record<string, unknown>;
}

export interface UpdateBookingLinkPresetDto {
  label?: string;
  description?: string | null;
  expiresAt?: string | null;
  maxUses?: number | null;
  metadata?: Record<string, unknown>;
}

export interface BookingLinkPresetQueryDto {
  page?: number;
  limit?: number;
  search?: string;
  isRevoked?: boolean;
  isExpired?: boolean;
}

export interface ResolvedFieldOverrideDto {
  fieldId: string;
  isLocked: boolean;
  value?: unknown;
}

export interface ResolvedBookingLinkPresetDto {
  calendarFormId: string;
  fields: ResolvedFieldOverrideDto[];
}
