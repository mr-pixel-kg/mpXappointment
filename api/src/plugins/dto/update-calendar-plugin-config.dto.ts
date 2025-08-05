import { PartialType } from '@nestjs/swagger';
import { CreateCalendarPluginConfigDto } from './create-calendar-plugin-config.dto';

export class UpdateCalendarPluginConfigDto extends PartialType(
  CreateCalendarPluginConfigDto,
) {}
