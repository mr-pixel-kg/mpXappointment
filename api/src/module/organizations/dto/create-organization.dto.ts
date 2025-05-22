import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOrganizationDto {
  @ApiProperty({
    description: 'The name of the organization',
    example: 'mr. pixel KG',
  })
  @IsString()
  name: string;

  @ApiProperty({
    description: 'A short description of the organization',
    example: 'the official organization to manage appointments for mr. pixel',
  })
  @IsString()
  description: string;
}
