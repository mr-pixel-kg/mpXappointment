import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

import { toInt } from './transforms';

export class QueueConfig {
  @IsInt()
  @Min(1)
  @Max(10)
  @Transform(({ value }) => toInt(value, 5))
  API_QUEUE_DEFAULT_RETRIES = 5;

  @IsInt()
  @Min(100)
  @Max(60000)
  @Transform(({ value }) => toInt(value, 1000))
  API_QUEUE_DEFAULT_BACKOFF_DELAY = 1000;
}
