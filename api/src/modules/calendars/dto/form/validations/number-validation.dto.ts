import { IsBoolean, IsNumber, IsOptional } from 'class-validator';

export class NumberValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;

    @IsOptional()
    @IsNumber()
    minLength: number | null = null;

    @IsOptional()
    @IsNumber()
    maxLength: number | null = null;
}