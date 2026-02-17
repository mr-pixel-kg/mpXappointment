import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdatePluginQuotaDto {
  @ApiPropertyOptional({
    description: 'Whether the plugin quota is provisioned',
  })
  @IsOptional()
  @IsBoolean()
  isProvisioned?: boolean;
}
