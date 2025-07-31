import { ApiProperty } from '@nestjs/swagger';
import { FormStepDto } from '@/modules/calendars/dto/form/step.dto';

export class ExternalCalendarDto {
    @ApiProperty({
        description: 'Calendar unique identifier',
        example: 'uuid-calendar-123'
    })
    id: string;

    @ApiProperty({
        description: 'Calendar name',
        example: 'Team Consultation'
    })
    name: string;

    @ApiProperty({
        description: 'URL-friendly calendar identifier',
        example: 'team-consultation'
    })
    slug: string;

    @ApiProperty({
        description: 'Calendar description',
        example: 'Book a consultation with our team'
    })
    description: string;

    @ApiProperty({
        description: 'Calendar form steps configuration',
        type: [FormStepDto]
    })
    formSteps: FormStepDto[];

    @ApiProperty({
        description: 'Calendar icon information',
        required: false
    })
    icon?: {
        url: string;
        updatedAt: string;
    };
}