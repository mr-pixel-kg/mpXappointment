import {
  IsString,
  IsDate,
  IsOptional,
  IsArray,
  IsEnum,
  ValidateNested,
  IsBoolean,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class AppointmentSyncDto {
  @IsString()
  id: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  confirmed?: boolean;

  @IsDate()
  @Type(() => Date)
  startTime: Date;

  @IsDate()
  @Type(() => Date)
  endTime: Date;

  @IsString()
  organizerEmail: string;

  @IsString()
  organizationId: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendeeDto)
  attendees?: AttendeeDto[];

  @IsOptional()
  @IsEnum(['normal', 'high', 'low'])
  priority?: 'normal' | 'high' | 'low';

  @IsOptional()
  @IsEnum(['free', 'busy', 'tentative', 'out-of-office'])
  showAs?: 'free' | 'busy' | 'tentative' | 'out-of-office';

  @IsOptional()
  @IsString()
  recurrenceRule?: string;

  @IsOptional()
  @Transform(({ value }) => JSON.stringify(value))
  metadata?: Record<string, any>;

  @IsOptional()
  @IsString()
  externalId?: string;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  lastSyncedAt?: Date;

  @IsOptional()
  @Transform(({ value }) => JSON.stringify(value))
  formStepsData?: Record<string, any>;
}

export class AttendeeDto {
  @IsString()
  email: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsEnum(['required', 'optional', 'resource'])
  type?: 'required' | 'optional' | 'resource';

  @IsOptional()
  @IsEnum(['accepted', 'declined', 'tentative', 'pending'])
  responseStatus?: 'accepted' | 'declined' | 'tentative' | 'pending';
}
