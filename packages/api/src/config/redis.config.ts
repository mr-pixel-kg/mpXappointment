import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

import { toInt } from './transforms';

export class RedisConfig {
  @IsString()
  @IsNotEmpty()
  API_REDIS_HOST: string;

  @IsInt()
  @Min(0)
  @Max(65_535)
  @Transform(({ value }) => toInt(value, 6379))
  API_REDIS_PORT = 6379;

  @IsInt()
  @Min(0)
  @Max(15)
  @Transform(({ value }) => toInt(value, 0))
  API_REDIS_DB = 0;
}
