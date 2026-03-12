import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StorageByOrganizationItemDto {
  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Organization name' })
  organizationName: string;

  @ApiProperty({ description: 'Organization slug' })
  organizationSlug: string;

  @ApiPropertyOptional({ description: 'Organization logo URL', nullable: true })
  logoUrl: string | null;

  @ApiProperty({ description: 'Number of files', example: 25 })
  count: number;

  @ApiProperty({ description: 'Total size in bytes', example: '268435456' })
  totalSize: string;

  @ApiProperty({ description: 'Percentage of total storage', example: 15.5 })
  percentage: number;
}
