import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ErrorResponseDto {
  @ApiProperty({ example: 400, description: 'HTTP status code' })
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: 'Validation failed',
    description: 'Error message or array of validation messages',
  })
  message: string | string[];

  @ApiPropertyOptional({
    example: 'Bad Request',
    description: 'Error type',
  })
  error?: string;

  @ApiProperty({ example: '/api/users', description: 'Request path' })
  path: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z', description: 'Timestamp' })
  timestamp: string;
}

export class BadRequestResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 400 })
  declare statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  declare error: string;
}

export class UnauthorizedResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 401 })
  declare statusCode: number;

  @ApiProperty({ example: 'Unauthorized' })
  declare error: string;
}

export class ForbiddenResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 403 })
  declare statusCode: number;

  @ApiProperty({ example: 'Forbidden' })
  declare error: string;
}

export class NotFoundResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 404 })
  declare statusCode: number;

  @ApiProperty({ example: 'Not Found' })
  declare error: string;
}

export class ConflictResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 409 })
  declare statusCode: number;

  @ApiProperty({ example: 'Conflict' })
  declare error: string;
}

export class UnprocessableEntityResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 422 })
  declare statusCode: number;

  @ApiProperty({ example: 'Unprocessable Entity' })
  declare error: string;
}

export class InternalServerErrorResponseDto extends ErrorResponseDto {
  @ApiProperty({ example: 500 })
  declare statusCode: number;

  @ApiProperty({ example: 'Internal Server Error' })
  declare error: string;
}
