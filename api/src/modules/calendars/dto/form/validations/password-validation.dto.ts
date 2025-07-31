import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';

export class PasswordValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean  = false;

    @IsOptional()
    @IsNumber()
    min: number | null = null;

    @IsOptional()
    @IsNumber()
    max: number | null = null;

    @IsOptional()
    @IsString()
    pattern: string | null = null;
}