import { IsBoolean, IsOptional } from 'class-validator';

export class CheckboxValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;
}