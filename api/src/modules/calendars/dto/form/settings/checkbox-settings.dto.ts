import { IsOptional, IsBoolean, IsString } from 'class-validator';

export class CheckboxSettingsDto {
    @IsOptional()
    @IsBoolean()
    defaultChecked: boolean = false;
}