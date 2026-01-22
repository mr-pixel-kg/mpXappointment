import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsString, ValidateNested } from 'class-validator';
import { Expose, Type } from 'class-transformer';

import { DayOfWeek } from '../enums/day-of-week.enum';
import { IsTimeFormat } from '../validators/is-time-format.validator';

export class CreateScheduleDto {
  @ApiProperty({
    enum: DayOfWeek,
    example: DayOfWeek.MONDAY,
    description: 'Day of week',
  })
  @IsEnum(DayOfWeek)
  dayOfWeek: DayOfWeek;

  @ApiProperty({ example: '09:00', description: 'Start time in HH:mm format (calendar timezone)' })
  @IsString()
  @IsTimeFormat()
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'End time in HH:mm format (calendar timezone)' })
  @IsString()
  @IsTimeFormat()
  endTime: string;
}

export class BulkSetSchedulesDto {
  @ApiProperty({
    type: [CreateScheduleDto],
    description: 'Array of schedules to set (replaces all existing)',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateScheduleDto)
  schedules: CreateScheduleDto[];
}

export class ScheduleResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ enum: DayOfWeek, example: DayOfWeek.MONDAY })
  @Expose()
  dayOfWeek: DayOfWeek;

  @ApiProperty({ example: '09:00', description: 'Start time in HH:mm format' })
  @Expose()
  startTime: string;

  @ApiProperty({ example: '17:00', description: 'End time in HH:mm format' })
  @Expose()
  endTime: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;
}
