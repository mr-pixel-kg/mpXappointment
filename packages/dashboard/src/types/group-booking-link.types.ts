export const GroupBookingTitleMode = {
  AUTO: 'auto',
  CUSTOM: 'custom',
} as const;

export type GroupBookingTitleMode =
  (typeof GroupBookingTitleMode)[keyof typeof GroupBookingTitleMode];

export const MAX_GROUP_PARTICIPANTS = 10;

export interface GroupBookingLinkCalendarDto {
  id: string;
  name: string;
  slug: string;
  color: string | null;
  avatarUrl: string | null;
  isActive: boolean;
}

export interface GroupBookingLinkHostFormDto {
  id: string;
  slug: string;
  formId: string;
  formName: string;
  isActive: boolean;
  calendar: GroupBookingLinkCalendarDto;
}

export interface GroupBookingLinkCreatorDto {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export interface GroupBookingLinkResponseDto {
  id: string;
  token: string;
  hostCalendarForm: GroupBookingLinkHostFormDto;
  participants: GroupBookingLinkCalendarDto[];
  titleMode: GroupBookingTitleMode;
  customTitle: string | null;
  description: string | null;
  showAvatars: boolean;
  bookingCount: number;
  lastBookedAt: string | null;
  createdBy: GroupBookingLinkCreatorDto | null;
  canManage: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGroupBookingLinkDto {
  hostCalendarFormId: string;
  participantCalendarIds: string[];
  titleMode?: GroupBookingTitleMode;
  customTitle?: string | null;
  description?: string | null;
  showAvatars?: boolean;
}

export type UpdateGroupBookingLinkDto = Partial<CreateGroupBookingLinkDto>;
