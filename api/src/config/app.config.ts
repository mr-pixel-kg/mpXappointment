import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsUrl, Max, Min } from 'class-validator';

import { toInt } from './transforms';

export class AppConfig {
  @IsInt()
  @Min(1)
  @Max(65_535)
  @Transform(({ value }) => toInt(value, 3000))
  API_PORT: number = 3000;

  @IsUrl({ require_tld: false })
  @IsOptional()
  API_WEB_URL?: string;
}
