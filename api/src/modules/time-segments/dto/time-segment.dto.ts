import {IsString, IsOptional, IsNotEmpty} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TimeSegmentDto {
    @ApiProperty({
        description: 'Recurrence rule in RRULE format',
        example: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
    })
    @IsString()
    @IsNotEmpty()
    rrule: string;

    @ApiProperty({
        description: 'Start time of the segment (24h format)',
        example: '09:00:00',
    })
    @IsString()
    @IsNotEmpty()
    startTime: string;

    @ApiProperty({
        description: 'End time of the segment (24h format)',
        example: '17:00:00',
    })
    @IsString()
    @IsNotEmpty()
    endTime: string;

    @ApiPropertyOptional({
        description: 'Optional availability type',
        example: 'available',
    })
    @IsOptional()
    @IsString()
    availabilityType?: string;
}
