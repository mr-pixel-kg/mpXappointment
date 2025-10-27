import { ApiProperty } from '@nestjs/swagger';
import { Form } from '@/modules/forms/entities/form.entity';

export class ExternalCalendarDto {
  @ApiProperty({
    description: 'Calendar unique identifier',
    example: 'uuid-calendar-123',
  })
  id: string;

  @ApiProperty({
    description: 'Calendar name',
    example: 'Team Consultation',
  })
  name: string;

  @ApiProperty({
    description: 'URL-friendly calendar identifier',
    example: 'team-consultation',
  })
  slug: string;

  @ApiProperty({
    description: 'Calendar description',
    example: 'Book a consultation with our team',
  })
  description: string;

  @ApiProperty({
    description: 'Whether the calendar is active and accepting bookings',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Calendar form configuration',
    type: Form,
    required: false,
  })
  form?: Form;

  @ApiProperty({
    description: 'Calendar icon information',
    required: false,
  })
  icon?: {
    url: string;
    updatedAt: string;
  };
}
