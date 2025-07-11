import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEnum,
    IsNotEmpty,
    IsObject,
    IsOptional,
    IsString,
    IsUrl,
    IsUUID,
    IsDateString,
} from 'class-validator';
import { NotificationPriority, NotificationType } from '../entities/notification.entity';

export class CreateNotificationDto {
    @ApiProperty({ example: 'New message received' })
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiProperty({ example: 'You have a new message from John.' })
    @IsString()
    @IsNotEmpty()
    message: string;

    @ApiProperty({ enum: NotificationType, default: NotificationType.GENERAL })
    @IsEnum(NotificationType)
    @IsOptional()
    type?: NotificationType;

    @ApiProperty({ enum: NotificationPriority, default: NotificationPriority.NORMAL })
    @IsEnum(NotificationPriority)
    @IsOptional()
    priority?: NotificationPriority;

    @ApiPropertyOptional({
        type: 'object',
        description: 'Optional payload with arbitrary data',
        additionalProperties: true,
    })
    @IsOptional()
    @IsObject()
    payload?: Record<string, any>;

    @ApiPropertyOptional({ example: 'https://your-app.com/action' })
    @IsOptional()
    @IsUrl()
    actionUrl?: string;
}
