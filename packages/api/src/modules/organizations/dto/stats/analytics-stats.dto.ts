import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export enum AnalyticsPeriod {
  TODAY = 'today',
  WEEK = 'week',
  MONTH = 'month',
  TOTAL = 'total',
}

export class AnalyticsQueryDto {
  @ApiPropertyOptional({
    enum: AnalyticsPeriod,
    default: AnalyticsPeriod.MONTH,
    description: 'Time period for analytics',
  })
  @IsOptional()
  @IsEnum(AnalyticsPeriod)
  period?: AnalyticsPeriod;
}

export class CalendarBreakdownItemDto {
  @ApiProperty({ format: 'uuid' })
  calendarId: string;

  @ApiProperty({ example: 'My Calendar' })
  calendarName: string;

  @ApiProperty({ example: '#3b82f6', nullable: true })
  calendarColor: string | null;

  @ApiProperty({ example: 15 })
  count: number;

  @ApiProperty({ example: 25.0 })
  percentage: number;
}

export class PeakDayItemDto {
  @ApiProperty({ example: 1, description: 'Day of week (0=Sunday, 1=Monday, ..., 6=Saturday)' })
  dayOfWeek: number;

  @ApiProperty({ example: 'Monday', description: 'Day name' })
  dayName: string;

  @ApiProperty({ example: 25, description: 'Number of appointments on this day' })
  count: number;

  @ApiProperty({ example: 20.0, description: 'Percentage of total appointments' })
  percentage: number;
}

export class AnalyticsStatsResponseDto {
  @ApiProperty({ enum: AnalyticsPeriod, description: 'The period these analytics cover' })
  period: AnalyticsPeriod;

  @ApiProperty({ type: [CalendarBreakdownItemDto], description: 'Calendar breakdown' })
  calendarBreakdown: CalendarBreakdownItemDto[];

  @ApiProperty({ type: [PeakDayItemDto], description: 'Peak booking days (all 7 days)' })
  peakDays: PeakDayItemDto[];
}
