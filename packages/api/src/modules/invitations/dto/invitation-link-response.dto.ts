import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class InvitationLinkResponseDto {
  @ApiProperty({ example: 'https://app.example.com/invitations/accept?token=...' })
  @Expose()
  link: string;
}
