import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class InvitationCodeResponseDto {
  @ApiProperty({ example: 'ABCD-1234' })
  @Expose()
  code: string;
}
