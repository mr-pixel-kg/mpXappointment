import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class DeregisterBookingInstanceDto {
  @ApiProperty({
    description: 'Unique instance identifier',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  instanceId: string;

  @ApiPropertyOptional({
    description:
      'Deployment identifier — when provided, only deregisters if the deploymentId matches (prevents old containers from deregistering new deployments)',
    example: '770e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID()
  @IsOptional()
  deploymentId?: string;
}
