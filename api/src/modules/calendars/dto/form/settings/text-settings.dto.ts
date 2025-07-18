import { IsOptional, IsString } from 'class-validator';

export class TextSettingsDto {
    @IsOptional()
    @IsString()
    placeholder: string | null = null;
}