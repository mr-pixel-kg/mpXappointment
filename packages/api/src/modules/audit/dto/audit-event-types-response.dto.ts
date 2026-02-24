import { ApiProperty } from '@nestjs/swagger';

export class EventTypeDto {
  @ApiProperty({ example: 'user.login' })
  value: string;

  @ApiProperty({ example: 250 })
  count: number;
}

export class AuditEventTypesResponseDto {
  @ApiProperty({ type: [EventTypeDto] })
  eventTypes: EventTypeDto[];
}
