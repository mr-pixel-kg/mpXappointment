import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, Matches } from 'class-validator';

export class DuplicateFormDto {
  @ApiProperty({
    description: 'New unique form identifier',
    example: 'booking/appointment-copy',
    pattern: '^[a-z0-9]+(?:[/-][a-z0-9]+)*$',
  })
  @IsString()
  @Matches(/^[a-z0-9]+(?:[/-][a-z0-9]+)*$/, {
    message:
      'Form ID must contain only lowercase letters, numbers, hyphens, and slashes',
  })
  newFormId: string;

  @ApiProperty({
    description: 'Optional new title for the duplicated form',
    example: 'Appointment Booking Form (Copy)',
    required: false,
  })
  @IsString()
  @IsOptional()
  newTitle?: string;
}
