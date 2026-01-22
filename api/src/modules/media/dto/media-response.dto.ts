import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class MediaResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'avatars' })
  @Expose()
  bucket: string;

  @ApiProperty({ example: 'users/123/avatar.webp' })
  @Expose()
  key: string;

  @ApiProperty({ example: 'my-profile-picture.jpg' })
  @Expose()
  originalName: string;

  @ApiProperty({ example: 'image/webp' })
  @Expose()
  mimeType: string;

  @ApiProperty({ example: 1024000 })
  @Expose()
  size: number;

  @ApiPropertyOptional({ example: '"abc123def456"' })
  @Expose()
  etag?: string;

  @ApiProperty({ example: 'https://cdn.example.com/avatars/users/123/avatar.webp' })
  @Expose()
  url: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  @Expose()
  updatedAt: Date;
}
