import { PartialType } from '@nestjs/swagger';

import { CreateGroupBookingLinkDto } from './create-group-booking-link.dto';

export class UpdateGroupBookingLinkDto extends PartialType(CreateGroupBookingLinkDto) {}
