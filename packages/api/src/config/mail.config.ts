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

import { MailProviderType } from '../modules/mail/constants/mail.constants';
import { toBoolean, toInt } from './transforms';

const isQueueEnabled = () => process.env.API_MAIL_QUEUE_ENABLED === 'true';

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

  @ValidateIf(isResendProvider)
  @IsString()
  @IsNotEmpty()
  API_RESEND_API_KEY: string;

  @IsBoolean()
  @IsOptional()
  @Transform(({ value }) => toBoolean(value, false))
  API_MAIL_QUEUE_ENABLED = false;

  @ValidateIf(isQueueEnabled)
  @IsInt()
  @Min(1)
  @Max(10)
  @Transform(({ value }) => toInt(value, 5))
  API_MAIL_QUEUE_MAX_RETRIES = 5;

  @ValidateIf(isQueueEnabled)
  @IsInt()
  @Min(100)
  @Max(60000)
  @Transform(({ value }) => toInt(value, 1000))
  API_MAIL_QUEUE_INITIAL_DELAY = 1000;

  @ValidateIf(isQueueEnabled)
  @IsInt()
  @Min(1)
  @Max(10)
  @Transform(({ value }) => toInt(value, 2))
  API_MAIL_QUEUE_RATE_LIMIT_MAX = 2;

  @ValidateIf(isQueueEnabled)
  @IsInt()
  @Min(100)
  @Max(60000)
  @Transform(({ value }) => toInt(value, 1000))
  API_MAIL_QUEUE_RATE_LIMIT_DURATION = 1000;

  @ValidateIf(isQueueEnabled)
  @IsInt()
  @Min(1)
  @Max(10)
  @Transform(({ value }) => toInt(value, 1))
  API_MAIL_QUEUE_CONCURRENCY = 1;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_COMPANY_NAME?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_STREET?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_CITY?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_REGISTRATION?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_VAT_ID?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_OWNER?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_PHONE?: string;

  @IsEmail()
  @IsOptional()
  API_MAIL_LEGAL_CONTACT_EMAIL?: string;

  @IsString()
  @IsOptional()
  API_MAIL_LEGAL_PRIVACY_URL?: string;
}
