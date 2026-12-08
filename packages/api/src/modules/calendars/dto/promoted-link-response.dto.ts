import { ApiProperty } from '@nestjs/swagger';

export class PromotedLinkFormDto {
  @ApiProperty({ description: 'Form name' })
  name: string;

  @ApiProperty({ nullable: true, type: String, description: 'Form description' })
  description: string | null;

  @ApiProperty({ nullable: true, type: String, description: 'Form favicon URL' })
  faviconUrl: string | null;
}

export class PromotedLinkResponseDto {
  @ApiProperty({ format: 'uuid', description: 'Booking link (calendar form) ID' })
  id: string;

  @ApiProperty({ description: 'Booking link slug' })
  slug: string;

  @ApiProperty({ description: 'Calendar slug' })
  calendarSlug: string;

  @ApiProperty({ description: 'Organization slug' })
  organizationSlug: string;

  @ApiProperty({ type: PromotedLinkFormDto, description: 'Form shown on the booking page' })
  form: PromotedLinkFormDto;
}
