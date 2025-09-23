import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class FieldOptionDto {
  @ApiProperty({
    description: 'Option label',
    example: 'Option 1',
  })
  @IsString()
  label: string;

  @ApiProperty({
    description: 'Option value',
    example: 'option1',
  })
  value: string | number | boolean;
}
