import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class QuotaItemDto {
  @ApiProperty({ example: 3, description: 'Currently used amount' })
  used: number;

  @ApiPropertyOptional({
    example: 10,
    nullable: true,
    description: 'Maximum allowed (null = unlimited)',
  })
  limit: number | null;
}

export class QuotasStatsResponseDto {
  @ApiProperty({ type: QuotaItemDto, description: 'Calendar quota usage' })
  calendars: QuotaItemDto;

  @ApiProperty({ type: QuotaItemDto, description: 'Form quota usage' })
  forms: QuotaItemDto;

  @ApiProperty({ type: QuotaItemDto, description: 'Member quota usage' })
  members: QuotaItemDto;
}
