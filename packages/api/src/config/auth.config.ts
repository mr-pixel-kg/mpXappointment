import { IsNotEmpty, IsString, Length, Matches, MinLength } from 'class-validator';

export class AuthConfig {
  @IsString()
  @IsNotEmpty()
  @MinLength(8, {
    message:
      'API_JWT_SECRET must be at least 8 characters. For production/staging, use at least 32 characters. Generate a secure secret with: openssl rand -base64 32',
  })
  API_JWT_SECRET: string;

  @IsString()
  @IsNotEmpty()
  API_JWT_EXPIRES_IN = '1h';

  @IsString()
  @IsNotEmpty()
  @MinLength(8, {
    message:
      'API_JWT_REFRESH_SECRET must be at least 8 characters. For production/staging, use at least 32 characters. Generate a secure secret with: openssl rand -base64 32',
  })
  API_JWT_REFRESH_SECRET: string;

  @IsString()
  @IsNotEmpty()
  API_JWT_REFRESH_EXPIRES_IN = '7d';

  @IsString()
  @IsNotEmpty()
  @Length(64, 64, {
    message:
      'API_2FA_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes). Generate with: openssl rand -hex 32',
  })
  @Matches(/^[0-9a-fA-F]{64}$/, {
    message: 'API_2FA_ENCRYPTION_KEY must be a valid 64-character hex string',
  })
  API_2FA_ENCRYPTION_KEY: string;

  @IsString()
  @IsNotEmpty()
  API_2FA_CHALLENGE_EXPIRES_IN = '5m';

  @IsString()
  @IsNotEmpty()
  API_2FA_EMAIL_OTP_EXPIRES_IN = '10m';

  @IsString()
  @IsNotEmpty()
  API_2FA_APP_NAME = 'mpXappointment';
}
