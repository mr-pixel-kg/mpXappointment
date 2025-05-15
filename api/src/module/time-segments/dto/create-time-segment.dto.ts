import { IsString, IsDate, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTimeSegmentDto {
    @ApiProperty({
        description: 'Start date and time of the time segment',
        example: '2025-06-01T08:00:00.000Z',
        type: String,
        format: 'date-time',
    })
    @Type(() => Date)
    @IsDate()
    startDateTime: Date;

    @ApiProperty({
        description: 'End date and time of the time segment',
        example: '2025-06-01T10:00:00.000Z',
        type: String,
        format: 'date-time',
    })
    @Type(() => Date)
    @IsDate()
    endDateTime: Date;

    @ApiPropertyOptional({
        description: 'Recurrence rule in RRULE format (optional)',
        example: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
    })
    @IsOptional()
    @IsString()
    recurrence?: string;
}
