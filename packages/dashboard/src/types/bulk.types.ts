export type BulkResourceType = 'invitations' | 'calendars' | 'forms' | 'calendar-forms' | 'members';
export type BulkRowStatus = 'created' | 'updated' | 'skipped' | 'failed';
export type ImportStep = 'select' | 'preview' | 'import' | 'results';
export type ImportMode = 'single' | 'multi';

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

export interface BulkExportOptions {
  invitations: boolean;
  calendars: boolean;
  forms: boolean;
  calendarForms: boolean;
  members: boolean;
  includeMedia: boolean;
}
