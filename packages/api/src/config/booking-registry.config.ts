import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsString, Max, Min, MinLength, ValidateIf } from 'class-validator';

import { toBoolean, toInt } from './transforms';

const isRegistryEnabled = () => process.env.API_BOOKING_REGISTRY_ENABLED === 'true';

export class BookingRegistryConfig {
  @IsBoolean()
  @Transform(({ value }) => toBoolean(value, false))
  API_BOOKING_REGISTRY_ENABLED = false;

  @ValidateIf(isRegistryEnabled)
  @IsString()
  @MinLength(32)
  API_BOOKING_REGISTRY_SECRET: string;

  @IsInt()
  @Min(30)
  @Max(600)
  @Transform(({ value }) => toInt(value, 90))
  API_BOOKING_REGISTRY_UNHEALTHY_THRESHOLD_SECONDS = 90;

  @IsInt()
  @Min(60)
  @Max(1800)
  @Transform(({ value }) => toInt(value, 300))
  API_BOOKING_REGISTRY_DEAD_THRESHOLD_SECONDS = 300;

  @IsInt()
  @Min(10)
  @Max(300)
  @Transform(({ value }) => toInt(value, 60))
  API_BOOKING_REGISTRY_CLEANUP_INTERVAL_SECONDS = 60;
}
