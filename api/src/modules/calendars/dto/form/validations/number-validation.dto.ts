import { IsBoolean, IsNumber, IsOptional } from 'class-validator';

export class NumberValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;

    @IsOptional()
    @IsNumber()
    min: number | null = null;

    @IsOptional()
    @IsNumber()
    max: number | null = null;
}