import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ResolvedFieldOverrideDto {
  @ApiProperty()
  fieldId: string;

  @ApiProperty()
  isLocked: boolean;

  @ApiPropertyOptional()
  value?: unknown;
}

export class ResolvedBookingLinkPresetDto {
  @ApiProperty()
  calendarFormId: string;

  @ApiProperty({ type: [ResolvedFieldOverrideDto] })
  fields: ResolvedFieldOverrideDto[];
}
