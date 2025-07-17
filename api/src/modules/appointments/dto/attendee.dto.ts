import {
    IsUUID,
    IsOptional,
    IsString,
    IsEmail,
    IsPhoneNumber,
    IsIn,
    IsBoolean,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AttendeeDto {
    @ApiProperty({
        description: 'User ID if attendee is a registered user',
        example: 'uuid-user-123',
        required: false,
    })
    @IsUUID()
    @IsOptional()
    userId?: string;

    @ApiProperty({
        description: 'First name of the attendee',
        example: 'Jane',
        required: false,
    })
    @IsString()
    @IsOptional()
    firstName?: string;

    @ApiProperty({
        description: 'Last name of the attendee',
        example: 'Doe',
        required: false,
    })
    @IsString()
    @IsOptional()
    lastName?: string;

    @ApiProperty({
        description: 'Email of the attendee',
        example: 'jane@example.com',
        required: false,
    })
    @IsEmail()
    @IsOptional()
    email?: string;

    @ApiProperty({
        description: 'Phone number of the attendee',
        example: '+1234567890',
        required: false,
    })
    @IsPhoneNumber()
    @IsOptional()
    phone?: string;

    @ApiProperty({
        description: 'Role or title of the attendee (e.g., "Client", "Team Lead")',
        example: 'Product Designer',
        required: false,
    })
    @IsString()
    @IsOptional()
    role?: string;

    @ApiProperty({
        description: 'Organization or company the attendee represents',
        example: 'Acme Inc.',
        required: false,
    })
    @IsString()
    @IsOptional()
    organization?: string;

    @ApiProperty({
        description: 'Whether the attendee wants email notifications',
        example: true,
        required: false,
    })
    @IsBoolean()
    @IsOptional()
    notifyByEmail?: boolean;
}