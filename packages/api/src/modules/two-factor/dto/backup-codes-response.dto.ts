import { ApiProperty } from '@nestjs/swagger';

export class BackupCodesResponseDto {
  @ApiProperty({ example: ['A3F7B2C9', 'D1E8F4A2'], type: [String] })
  backupCodes: string[];
}
