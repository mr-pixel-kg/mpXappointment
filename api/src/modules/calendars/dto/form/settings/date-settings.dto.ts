import { IsOptional, IsString } from 'class-validator';

export class DateSettingsDto {
    @IsOptional()
    @IsString()
    minDate: string | null  = null;

    @IsOptional()
    @IsString()
    maxDate: string | null = null;
}