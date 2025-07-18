import {IsNumber, IsOptional, IsString} from 'class-validator';

export class NumberSettingsDto {
    @IsOptional()
    @IsString()
    placeholder: string | null = null;

    @IsOptional()
    @IsNumber()
    step: number = 1;
}