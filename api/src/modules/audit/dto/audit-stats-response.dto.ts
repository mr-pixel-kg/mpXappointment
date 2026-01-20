import { ApiProperty } from '@nestjs/swagger';

export class EventsOverTimeDto {
  @ApiProperty({ example: '2024-01-15' })
  date: string;

  @ApiProperty({ example: 150 })
  success: number;

  @ApiProperty({ example: 5 })
  failure: number;
}

export class EventsByTypeDto {
  @ApiProperty({ example: 'user.login' })
  eventType: string;

  @ApiProperty({ example: 250 })
  count: number;
}

export class EventsByResourceTypeDto {
  @ApiProperty({ example: 'user' })
  resourceType: string;

  @ApiProperty({ example: 350 })
  count: number;
}

export class TopActorDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  actorId: string;

  @ApiProperty({ example: 'john@example.com' })
  actorUsername: string;

  @ApiProperty({ example: 125 })
  count: number;
}

export class RecentActivityDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'user.login' })
  eventType: string;

  @ApiProperty({ example: 'user' })
  resourceType: string;

  @ApiProperty({ example: 'success' })
  status: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;
}

export class AuditStatsResponseDto {
  @ApiProperty({ example: 1500 })
  totalEvents: number;

  @ApiProperty({ example: 1450 })
  successCount: number;

  @ApiProperty({ example: 50 })
  failureCount: number;

  @ApiProperty({ example: 96.67 })
  successRate: number;

  @ApiProperty({ example: 75 })
  todayCount: number;

  @ApiProperty({ type: [EventsOverTimeDto] })
  eventsOverTime: EventsOverTimeDto[];

  @ApiProperty({ type: [EventsByTypeDto] })
  eventsByType: EventsByTypeDto[];

  @ApiProperty({ type: [EventsByResourceTypeDto] })
  eventsByResourceType: EventsByResourceTypeDto[];

  @ApiProperty({ type: [TopActorDto] })
  topActors: TopActorDto[];

  @ApiProperty({ type: [RecentActivityDto] })
  recentActivity: RecentActivityDto[];
}
