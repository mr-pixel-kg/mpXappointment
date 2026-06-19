import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, Min } from 'class-validator';

export class CreateQuotaDto {
  @ApiPropertyOptional({
    description: 'Maximum number of users allowed in the organization',
    default: 10,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxUsers?: number;

  @ApiPropertyOptional({
    description: 'Maximum number of calendars allowed in the organization',
    default: 5,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxCalendars?: number;

  @ApiPropertyOptional({
    description: 'Maximum number of forms allowed in the organization',
    default: 5,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxForms?: number;

  @ApiPropertyOptional({
    description: 'Whether the quota is active',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: 'Whether API keys are enabled for the organization',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  apiKeysEnabled?: boolean;
}
