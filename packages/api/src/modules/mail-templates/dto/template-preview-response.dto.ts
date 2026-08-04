import { ApiProperty } from '@nestjs/swagger';

export class TemplatePreviewResponseDto {
  @ApiProperty({ description: 'Fully rendered email HTML including the surrounding layout' })
  html: string;

  @ApiProperty({
    description: 'Rendered subject line, null when no subject template was supplied',
    nullable: true,
  })
  subject: string | null;
}
