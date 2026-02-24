import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import { StatusProviderType } from '../modules/status/constants/status.constants';
import { toBoolean, toInt } from './transforms';

const isStatusEnabled = () => process.env.API_STATUS_ENABLED === 'true';
const isUptimeKumaProvider = () =>
  isStatusEnabled() && process.env.API_STATUS_PROVIDER === 'uptime-kuma';

export class StatusConfig {
  @IsBoolean()
  @Transform(({ value }) => toBoolean(value, false))
  API_STATUS_ENABLED = false;

  @ValidateIf(isStatusEnabled)
  @IsEnum(StatusProviderType)
  @Transform(({ value }: { value: unknown }) => value ?? StatusProviderType.UPTIME_KUMA)
  API_STATUS_PROVIDER: StatusProviderType = StatusProviderType.UPTIME_KUMA;

  @ValidateIf(isUptimeKumaProvider)
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  API_STATUS_UPTIME_KUMA_URL: string;

  @ValidateIf(isUptimeKumaProvider)
  @IsString()
  @IsNotEmpty()
  API_STATUS_UPTIME_KUMA_SLUG: string;

  @IsBoolean()
  @Transform(({ value }) => toBoolean(value, true))
  API_STATUS_CACHE_ENABLED = true;

  @IsInt()
  @Min(5)
  @Max(300)
  @Transform(({ value }) => toInt(value, 30))
  API_STATUS_CACHE_TTL_SECONDS = 30;

  @IsInt()
  @Min(1000)
  @Max(30000)
  @Transform(({ value }) => toInt(value, 5000))
  API_STATUS_REQUEST_TIMEOUT = 5000;
}
