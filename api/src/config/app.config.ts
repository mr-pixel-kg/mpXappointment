import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

import { toInt } from './transforms';

export type LogLevel = 'error' | 'warn' | 'log' | 'debug' | 'verbose';

export class AppConfig {
  @IsInt()
  @Min(1)
  @Max(65_535)
  @Transform(({ value }) => toInt(value, 3000))
  API_PORT: number = 3000;

  @IsString()
  @IsIn(['error', 'warn', 'log', 'debug', 'verbose'])
  @IsOptional()
  API_LOG_LEVEL: LogLevel = 'log';

  @IsUrl({ require_tld: false })
  @IsOptional()
  API_WEB_URL?: string;
}
