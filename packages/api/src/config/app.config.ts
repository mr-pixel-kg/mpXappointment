import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, Max, Min } from 'class-validator';

import { toInt } from './transforms';

export enum ApiEnvironment {
  Development = 'development',
  Production = 'production',
}

export type LogLevel = 'error' | 'warn' | 'log' | 'debug' | 'verbose';

export class AppConfig {
  @IsEnum(ApiEnvironment)
  @IsOptional()
  API_ENVIRONMENT: ApiEnvironment = ApiEnvironment.Development;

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
  API_DASHBOARD_URL?: string;

  @IsUrl({ require_tld: false })
  @IsOptional()
  API_BASE_URL?: string;
}
