import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import { MailProviderType } from '../mail/constants/mail.constants';
import { toBoolean, toInt } from './transforms';

const isSmtpProvider = () => process.env.API_MAIL_PROVIDER !== 'resend';
const isResendProvider = () => process.env.API_MAIL_PROVIDER === 'resend';

export class MailConfig {
  @IsEnum(MailProviderType)
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value ?? MailProviderType.SMTP)
  API_MAIL_PROVIDER: MailProviderType = MailProviderType.SMTP;

  @IsString()
  @IsNotEmpty()
  API_MAIL_FROM_NAME = 'mpXappointment';

  @IsEmail()
  @IsNotEmpty()
  API_MAIL_FROM_ADDRESS: string;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => toBoolean(value, false))
  API_MAIL_VERIFY_CONNECTION = false;

  // SMTP Configuration - required when using SMTP provider
  @ValidateIf(isSmtpProvider)
  @IsString()
  @IsNotEmpty()
  API_SMTP_HOST: string;

  @ValidateIf(isSmtpProvider)
  @IsInt()
  @Min(1)
  @Max(65_535)
  @Transform(({ value }) => toInt(value, 587))
  API_SMTP_PORT: number = 587;

  @ValidateIf(isSmtpProvider)
  @IsBoolean()
  @Transform(({ value }) => toBoolean(value, false))
  API_SMTP_SECURE: boolean = false;

  @IsString()
  @IsOptional()
  API_SMTP_USER?: string;

  @IsString()
  @IsOptional()
  API_SMTP_PASS?: string;

  // Resend Configuration - required when using Resend provider
  @ValidateIf(isResendProvider)
  @IsString()
  @IsNotEmpty()
  API_RESEND_API_KEY: string;
}
