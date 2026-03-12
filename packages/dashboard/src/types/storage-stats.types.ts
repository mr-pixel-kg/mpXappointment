import type { PaginationQueryDto, SortOrder } from './api.types';

export interface StorageSummary {
  totalSize: string;
  totalFiles: number;
  averageFileSize: string;
}

export interface StorageByMimeTypeItem {
  mimeType: string;
  count: number;
  totalSize: string;
  percentage: number;
}

export interface StorageByResourceTypeItem {
  resourceType: string;
  count: number;
  totalSize: string;
  percentage: number;
}

export interface StorageGrowthItem {
  month: string;
  count: number;
  totalSize: string;
  cumulativeSize: string;
}

export interface StorageStats {
  summary: StorageSummary;
  byMimeType: StorageByMimeTypeItem[];
  byResourceType: StorageByResourceTypeItem[];
  growth: StorageGrowthItem[];
}

export interface StorageByOrganizationItem {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  logoUrl: string | null;
  count: number;
  totalSize: string;
  percentage: number;
}

export const StorageByOrgSortField = {
  ORGANIZATION_NAME: 'organizationName',
  TOTAL_SIZE: 'totalSize',
  FILE_COUNT: 'fileCount',
} as const;

export type StorageByOrgSortField =
  (typeof StorageByOrgSortField)[keyof typeof StorageByOrgSortField];

export interface StorageByOrgQueryDto extends PaginationQueryDto {
  sortBy?: StorageByOrgSortField;
  sortOrder?: SortOrder;
}
