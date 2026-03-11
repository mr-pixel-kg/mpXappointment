import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

import { BookingInstanceStatus } from '../constants/booking-registry.constants';

@Exclude()
export class OrgBookingInstanceResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'https://booking-mrpixel.mpxappointment.app' })
  @Expose()
  baseUrl: string;

  @ApiProperty({ enum: BookingInstanceStatus, example: BookingInstanceStatus.HEALTHY })
  @Expose()
  status: BookingInstanceStatus;

  @ApiProperty({ example: '0.3.21' })
  @Expose()
  instanceVersion: string;

  @ApiPropertyOptional({ example: 'mr-pixel-kg', nullable: true })
  @Expose()
  organizationSlug: string | null;
}
