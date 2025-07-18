import { IsBoolean, IsOptional } from 'class-validator';

export class DateValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;
}