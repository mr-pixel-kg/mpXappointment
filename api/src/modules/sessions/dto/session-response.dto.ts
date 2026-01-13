import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class SessionResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  expiresAt: Date;

  @ApiPropertyOptional({ example: '192.168.1.1' })
  @Expose()
  ipAddress?: string;

  @ApiPropertyOptional({ example: 'Desktop' })
  @Expose()
  device?: string;

  @ApiPropertyOptional({ example: 'Chrome' })
  @Expose()
  browser?: string;

  @ApiPropertyOptional({ example: 'Windows 10' })
  @Expose()
  os?: string;

  @ApiProperty({ example: true, description: 'Whether this is the current session' })
  @Expose()
  isCurrent: boolean;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  updatedAt: Date;
}
