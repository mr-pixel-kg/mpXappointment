import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class ActivityQueryDto {
  @ApiPropertyOptional({
    default: 5,
    minimum: 1,
    maximum: 20,
    description: 'Number of recent activity items to return',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  @Type(() => Number)
  limit?: number;
}

export class RecentActivityItemDto {
  @ApiProperty({ format: 'uuid', description: 'Activity ID' })
  id: string;

  @ApiProperty({ example: 'appointment.created', description: 'Event type' })
  eventType: string;

  @ApiProperty({ example: 'appointment', description: 'Resource type' })
  resourceType: string;

  @ApiProperty({ example: 'success', description: 'Status of the action' })
  status: string;

  @ApiProperty({ type: Date, description: 'When the activity occurred' })
  createdAt: Date;

  @ApiPropertyOptional({ example: 'John Doe', description: 'Resource name if available' })
  resourceName?: string;
}

export class ActivityStatsResponseDto {
  @ApiProperty({ type: [RecentActivityItemDto], description: 'Recent activity items' })
  activity: RecentActivityItemDto[];
}
