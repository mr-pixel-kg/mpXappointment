import { IsISO8601, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAppointmentDto {
    @ApiProperty({
        example: new Date().toISOString(),
        description: 'ISO8601 UTC start time of the appointment',
    })
    @IsISO8601()
    start: string;

    @ApiProperty({
        example: new Date(new Date().getTime() + 30 * 60 * 1000).toISOString(),
        description: 'ISO8601 UTC end time of the appointment',
    })
    @IsISO8601()
    end: string;
}
