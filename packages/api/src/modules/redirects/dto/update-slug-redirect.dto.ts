import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateSlugRedirectDto {
  @ApiProperty({ description: 'Whether the redirect is applied' })
  @IsBoolean()
  isActive: boolean;
}
