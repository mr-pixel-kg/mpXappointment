import { ApiProperty } from '@nestjs/swagger';

export class OrganizationStatsResponseDto {
  @ApiProperty({ example: 5, description: 'Number of members' })
  memberCount: number;

  @ApiProperty({ example: 3, description: 'Number of calendars' })
  calendarCount: number;

  @ApiProperty({ example: 2, description: 'Number of forms' })
  formCount: number;

  @ApiProperty({ example: 150, description: 'Number of appointments' })
  appointmentCount: number;
}
