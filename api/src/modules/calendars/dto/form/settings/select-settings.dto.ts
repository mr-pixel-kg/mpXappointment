import {IsOptional, IsArray, IsString, ValidateNested, ValidateIf} from 'class-validator';
import {Type} from "class-transformer";

class OptionDto {
    @IsString()
    label: string;

    @ValidateIf((obj) => typeof obj.value === 'string')
    @IsString()
    @ValidateIf((obj) => typeof obj.value === 'number')
    @IsOptional()
    value: string | number;
}

export class SelectSettingsDto {
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OptionDto)
    options: OptionDto[] = [];

    @IsOptional()
    @IsString()
    placeholder: string | null = null;
}