import { ApiProperty } from '@nestjs/swagger';

export class StorageSummaryDto {
  @ApiProperty({ description: 'Total storage size in bytes', example: '1073741824' })
  totalSize: string;

  @ApiProperty({ description: 'Total number of files', example: 150 })
  totalFiles: number;

  @ApiProperty({ description: 'Average file size in bytes', example: '7158278' })
  averageFileSize: string;
}

export class StorageByMimeTypeItemDto {
  @ApiProperty({ description: 'MIME type', example: 'image/png' })
  mimeType: string;

  @ApiProperty({ description: 'Number of files', example: 45 })
  count: number;

  @ApiProperty({ description: 'Total size in bytes', example: '536870912' })
  totalSize: string;

  @ApiProperty({ description: 'Percentage of total storage', example: 50 })
  percentage: number;
}

export class StorageByResourceTypeItemDto {
  @ApiProperty({
    description: 'Resource type (e.g. organizations, calendars)',
    example: 'organizations',
  })
  resourceType: string;

  @ApiProperty({ description: 'Number of files', example: 30 })
  count: number;

  @ApiProperty({ description: 'Total size in bytes', example: '268435456' })
  totalSize: string;

  @ApiProperty({ description: 'Percentage of total storage', example: 25 })
  percentage: number;
}

export class StorageGrowthItemDto {
  @ApiProperty({ description: 'Month in YYYY-MM format', example: '2024-01' })
  month: string;

  @ApiProperty({ description: 'Number of files uploaded this month', example: 12 })
  count: number;

  @ApiProperty({ description: 'Total size uploaded this month in bytes', example: '67108864' })
  totalSize: string;

  @ApiProperty({
    description: 'Cumulative storage size up to this month in bytes',
    example: '536870912',
  })
  cumulativeSize: string;
}

export class StorageStatsResponseDto {
  @ApiProperty({ type: StorageSummaryDto })
  summary: StorageSummaryDto;

  @ApiProperty({ type: [StorageByMimeTypeItemDto] })
  byMimeType: StorageByMimeTypeItemDto[];

  @ApiProperty({ type: [StorageByResourceTypeItemDto] })
  byResourceType: StorageByResourceTypeItemDto[];

  @ApiProperty({ type: [StorageGrowthItemDto] })
  growth: StorageGrowthItemDto[];
}
