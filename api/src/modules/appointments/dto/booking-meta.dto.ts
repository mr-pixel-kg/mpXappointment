import { IsOptional, IsString, IsEnum, IsIP } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum BookingSource {
    WEB = 'web',
    MOBILE = 'mobile',
    API = 'api',
    OTHER = 'other',
}

export class BookingMetadataDto {
    @ApiProperty({
        description: 'IP address of the person who created the booking',
        example: '192.168.1.1',
        required: false,
    })
    @IsIP()
    @IsOptional()
    ip?: string;

    @ApiProperty({
        description: 'Device type used to make the booking (e.g., desktop, mobile)',
        example: 'desktop',
        required: false,
    })
    @IsString()
    @IsOptional()
    deviceType?: string;

    @ApiProperty({
        description: 'User agent string of the browser or client',
        example: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)...',
        required: false,
    })
    @IsString()
    @IsOptional()
    userAgent?: string;

    @ApiProperty({
        description: 'Where the booking was made from',
        example: BookingSource.WEB,
        enum: BookingSource,
        required: false,
    })
    @IsEnum(BookingSource)
    @IsOptional()
    source?: BookingSource;

    @ApiProperty({
        description: 'Optional ULM code (unique identifier or tracking reference)',
        example: 'ULM-XYZ-20250715',
        required: false,
    })
    @IsString()
    @IsOptional()
    ulmCode?: string;
}