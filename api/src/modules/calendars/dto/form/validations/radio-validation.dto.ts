import { IsBoolean, IsOptional } from 'class-validator';

export class RadioValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;
}