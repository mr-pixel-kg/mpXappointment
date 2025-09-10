import { PartialType } from '@nestjs/swagger';
import { CreatePluginConfigDto } from './create-plugin-config.dto';

export class UpdatePluginConfigDto extends PartialType(CreatePluginConfigDto) {}
