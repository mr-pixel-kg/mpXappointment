import { ApiProperty } from '@nestjs/swagger';

export class TimeSlotDto {
    @ApiProperty({
        description: 'Slot start time in ISO format',
        example: '2025-01-15T10:00:00.000Z'
    })
    start: string;

    @ApiProperty({
        description: 'Slot end time in ISO format',
        example: '2025-01-15T10:30:00.000Z'
    })
    end: string;
}