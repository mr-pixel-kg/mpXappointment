export interface Session {
  id: string;
  expiresAt: string;
  ipAddress?: string;
  userAgent?: string;
  device?: string;
  browser?: string;
  os?: string;
  createdAt: string;
  updatedAt: string;
}

export const SessionSortField = {
  CREATED_AT: 'created_at',
  EXPIRES_AT: 'expires_at',
} as const;

export type SessionSortField = (typeof SessionSortField)[keyof typeof SessionSortField];

export const SortOrder = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export type SortOrder = (typeof SortOrder)[keyof typeof SortOrder];

export interface SessionQueryDto {
  page?: number;
  limit?: number;
  sort?: SessionSortField;
  order?: SortOrder;
}
