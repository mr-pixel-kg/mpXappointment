export enum BulkResourceType {
  INVITATIONS = 'invitations',
  CALENDARS = 'calendars',
  FORMS = 'forms',
  CALENDAR_FORMS = 'calendar-forms',
  MEMBERS = 'members',
}

export enum BulkRowStatus {
  CREATED = 'created',
  UPDATED = 'updated',
  SKIPPED = 'skipped',
  FAILED = 'failed',
}

export interface BulkRowResult {
  row: number;
  status: BulkRowStatus;
  identifier?: string;
  resourceId?: string;
  reason?: string;
}

export interface BulkImportResult {
  resourceType: BulkResourceType;
  total: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  dryRun: boolean;
  results: BulkRowResult[];
}

export interface BulkExportManifest {
  version: string;
  exportedAt: string;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  exportedBy: string;
  contents: {
    resourceType: string;
    filename: string;
    rowCount: number;
  }[];
  mediaCount: number;
}

export interface BulkImportResponse {
  results: BulkImportResult[];
  manifest?: BulkExportManifest;
}

export const INVITATION_CSV_COLUMNS = {
  required: ['email'] as const,
  optional: ['role', 'language'] as const,
  all: ['email', 'role', 'language'] as const,
};

export const CALENDAR_CSV_COLUMNS = {
  required: ['name', 'owner'] as const,
  optional: [
    'slug',
    'description',
    'color',
    'timezone',
    'visibility',
    'isActive',
    'editors',
    'viewers',
    'avatarMediaId',
    'avatarUrl',
  ] as const,
  all: [
    'name',
    'slug',
    'description',
    'color',
    'timezone',
    'visibility',
    'isActive',
    'owner',
    'editors',
    'viewers',
    'avatarMediaId',
    'avatarUrl',
  ] as const,
};

export const FORM_CSV_COLUMNS = {
  required: ['name', 'owner'] as const,
  optional: [
    'slug',
    'description',
    'color',
    'visibility',
    'isActive',
    'schema',
    'editors',
    'viewers',
  ] as const,
  all: [
    'name',
    'slug',
    'description',
    'color',
    'visibility',
    'isActive',
    'schema',
    'owner',
    'editors',
    'viewers',
  ] as const,
};

export const CALENDAR_FORM_CSV_COLUMNS = {
  required: ['calendar', 'form'] as const,
  optional: ['slug', 'isActive', 'confirmationRequired'] as const,
  all: ['calendar', 'form', 'slug', 'isActive', 'confirmationRequired'] as const,
};

export const MEMBER_CSV_COLUMNS = INVITATION_CSV_COLUMNS;
