import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';

import { CreateAvailabilityScheduleDto } from './create-availability-schedule.dto';

export class BulkSetAvailabilitySchedulesDto {
  @ApiProperty({
    type: [CreateAvailabilityScheduleDto],
    description: 'Array of schedules to set. Replaces all existing schedules.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAvailabilityScheduleDto)
  schedules: CreateAvailabilityScheduleDto[];
}
