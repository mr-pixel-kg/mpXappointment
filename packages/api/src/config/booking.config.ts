import { IsOptional, IsUrl } from 'class-validator';

export class BookingConfig {
  @IsUrl({ require_tld: false })
  @IsOptional()
  API_BOOKING_URL?: string;
}
