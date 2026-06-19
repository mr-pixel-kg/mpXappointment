import { ApiProperty } from '@nestjs/swagger';

import { ApiKeyResponseDto } from './api-key-response.dto';

export class ApiKeyCreatedResponseDto extends ApiKeyResponseDto {
  @ApiProperty({ description: 'The full API key, shown only once at creation' })
  key: string;
}
