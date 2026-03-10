import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsObject, IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';

export class RegisterBookingInstanceDto {
  @ApiProperty({
    description: 'Unique instance identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  instanceId: string;

  @ApiPropertyOptional({
    description: 'Organization slug this instance serves',
    example: 'mr-pixel-kg',
  })
  @IsString()
  @MaxLength(100)
  @IsOptional()
  organizationSlug?: string;

  @ApiProperty({ description: 'Booking module version', example: '0.3.21' })
  @IsString()
  @MaxLength(50)
  version: string;

  @ApiProperty({
    description: 'Public base URL of the instance',
    example: 'https://booking-mrpixel.mpxappointment.app',
  })
  @IsUrl({ require_tld: false })
  baseUrl: string;

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsObject()
  @IsOptional()
  metadata?: Record<string, unknown>;
}
