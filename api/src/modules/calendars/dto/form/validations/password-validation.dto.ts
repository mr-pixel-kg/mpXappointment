import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class PasswordValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean  = false;

    @IsOptional()
    @IsNumber()
    minLength: number | null = null;

    @IsOptional()
    @IsNumber()
    maxLength: number | null = null;

    @IsOptional()
    @IsString()
    pattern: string | null = null;
}