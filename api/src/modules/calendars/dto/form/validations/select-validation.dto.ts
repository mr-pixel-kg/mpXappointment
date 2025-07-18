import { IsBoolean, IsOptional } from 'class-validator';

export class SelectValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;
}