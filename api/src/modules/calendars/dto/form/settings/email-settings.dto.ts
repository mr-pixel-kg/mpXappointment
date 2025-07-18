import { IsOptional, IsString } from 'class-validator';

export class EmailSettingsDto {
    @IsOptional()
    @IsString()
    placeholder: string | null  = null;
}