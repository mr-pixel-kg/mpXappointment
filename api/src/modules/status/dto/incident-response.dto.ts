import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Incident, IncidentStyle } from '../interfaces/status.interface';

export class IncidentResponseDto implements Incident {
  @ApiProperty({ example: '1', description: 'Unique incident identifier' })
  id: string;

  @ApiProperty({ example: 'API Degraded Performance', description: 'Incident title' })
  title: string;

  @ApiProperty({
    example: 'Users may experience slow response times',
    description: 'Incident content/description',
  })
  content: string;

  @ApiProperty({
    enum: IncidentStyle,
    example: IncidentStyle.WARNING,
    description: 'Incident severity style',
  })
  style: IncidentStyle;

  @ApiProperty({
    example: '2024-01-15T10:00:00.000Z',
    description: 'When the incident was created',
  })
  createdAt: Date;

  @ApiPropertyOptional({
    example: '2024-01-15T10:30:00.000Z',
    description: 'When the incident was last updated',
    nullable: true,
  })
  updatedAt: Date | null;
}
