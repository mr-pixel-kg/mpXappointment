import { PartialType } from '@nestjs/swagger';
import { CreateTimeSegmentDto } from '@/module/time-segments/dto/create-time-segment.dto';

export class UpdateTimeSegmentDto extends PartialType(CreateTimeSegmentDto) {}
