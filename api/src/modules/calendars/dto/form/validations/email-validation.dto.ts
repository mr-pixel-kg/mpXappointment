import {IsBoolean, IsOptional, IsString} from "class-validator";

export class EmailValidationRulesDto {
    @IsOptional()
    @IsBoolean()
    required: boolean = false;

    @IsOptional()
    @IsString()
    pattern: string | null = null;
}