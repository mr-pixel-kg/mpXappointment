import { IsOptional, IsBoolean } from 'class-validator';

export class CheckboxSettingsDto {
  @IsOptional()
  @IsBoolean()
  defaultChecked: boolean = false;
}
