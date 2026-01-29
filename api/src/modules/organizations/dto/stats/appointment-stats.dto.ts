import { ApiProperty } from '@nestjs/swagger';

export class StatValueDto {
  @ApiProperty({ example: 15, description: 'Current value' })
  value: number;

  @ApiProperty({ example: 12, description: 'Previous period value for comparison' })
  previousValue: number;

  @ApiProperty({ example: 3, description: 'Absolute change from previous period' })
  delta: number;

  @ApiProperty({ example: 25.0, description: 'Percentage change from previous period' })
  deltaPercent: number;
}

export class DailySeriesItemDto {
  @ApiProperty({ example: '2025-01-15', description: 'Date in YYYY-MM-DD format' })
  date: string;

  @ApiProperty({ example: 5, description: 'Value for this day' })
  value: number;
}

export class HourlySeriesItemDto {
  @ApiProperty({ example: 0, description: 'Hour of day (0-23)' })
  hour: number;

  @ApiProperty({ example: 5, description: 'Appointment count for this hour' })
  value: number;
}

export class MonthlySeriesItemDto {
  @ApiProperty({ example: '2025-01', description: 'Month in YYYY-MM format' })
  month: string;

  @ApiProperty({ example: 150, description: 'Appointment count for this month' })
  value: number;
}

export class AppointmentSeriesDto {
  @ApiProperty({ type: [HourlySeriesItemDto], description: '24 hours of today appointment data' })
  hourly: HourlySeriesItemDto[];

  @ApiProperty({ type: [DailySeriesItemDto], description: 'Daily appointment data for the month' })
  daily: DailySeriesItemDto[];

  @ApiProperty({ type: [MonthlySeriesItemDto], description: 'Last 12 months of appointment data' })
  monthly: MonthlySeriesItemDto[];
}

export class AppointmentStatsResponseDto {
  @ApiProperty({ type: StatValueDto, description: "Today's appointments" })
  today: StatValueDto;

  @ApiProperty({ type: StatValueDto, description: "This week's appointments" })
  week: StatValueDto;

  @ApiProperty({ type: StatValueDto, description: "This month's appointments" })
  month: StatValueDto;

  @ApiProperty({ type: StatValueDto, description: 'All time appointments' })
  total: StatValueDto;

  @ApiProperty({ type: AppointmentSeriesDto, description: 'Time series data' })
  series: AppointmentSeriesDto;
}
