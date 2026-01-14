import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';

import { DayOfWeek } from '../enums/day-of-week.enum';

export class AvailabilityScheduleResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ enum: DayOfWeek, example: DayOfWeek.MONDAY })
  @Expose()
  dayOfWeek: DayOfWeek;

  @ApiProperty({ example: '09:00' })
  @Expose()
  startTime: string;

  @ApiProperty({ example: '17:00' })
  @Expose()
  endTime: string;

  @ApiProperty({ example: true })
  @Expose()
  isActive: boolean;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}
