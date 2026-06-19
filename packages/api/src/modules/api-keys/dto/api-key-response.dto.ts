import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export type ApiKeyStatus = 'active' | 'revoked' | 'expired';

export class ApiKeyCreatedByDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  email: string;
}

export class ApiKeyResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  last4: string;

  @ApiProperty({ type: [String] })
  scopes: string[];

  @ApiProperty({ enum: ['active', 'revoked', 'expired'] })
  status: ApiKeyStatus;

  @ApiPropertyOptional({ type: Date, nullable: true })
  expiresAt: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  lastUsedAt: Date | null;

  @ApiPropertyOptional({ type: Date, nullable: true })
  revokedAt: Date | null;

  @ApiPropertyOptional({ type: ApiKeyCreatedByDto, nullable: true })
  createdBy: ApiKeyCreatedByDto | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
