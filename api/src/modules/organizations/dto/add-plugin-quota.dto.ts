import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { PluginIdEnum } from '../../plugins/constants/plugin.constants';

export class AddPluginQuotaDto {
  @ApiProperty({
    description: 'The plugin ID to add to the quota',
    enum: PluginIdEnum,
    example: PluginIdEnum.MICROSOFT_CALENDAR,
  })
  @IsEnum(PluginIdEnum)
  pluginId: PluginIdEnum;

  @ApiPropertyOptional({
    description: 'Whether the plugin quota is provisioned',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  isProvisioned?: boolean;
}
