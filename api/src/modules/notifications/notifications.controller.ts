import {
    Body,
    Controller,
    DefaultValuePipe,
    Delete,
    Get,
    Param,
    ParseBoolPipe,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import {NotificationsService} from './notifications.service';
import {ApiOperation, ApiParam, ApiQuery, ApiTags} from '@nestjs/swagger';
import {Notification, NotificationPriority, NotificationType} from './entities/notification.entity';
import {ApiPaginationQuery} from '@/common/decorators/api-pagination-query.decorator';
import {RequiredMembershipRole} from '@/modules/memberships/decorators/membership-role.decorator';
import {MembershipRole} from '@/modules/memberships/enums/membership-role.enum';
import {Paginate, Paginated, PaginateQuery} from 'nestjs-paginate';
import {CurrentMembership} from '@/modules/memberships/decorators/current-membership.decorator';
import {Membership} from '@/modules/memberships/entities/membership.entity';
import {User} from '@/modules/users/entities/user.entity';
import {Auth} from '@/modules/auth/decorators/auth.decorator';
import {AuthType} from '@/modules/auth/enums/auth-type.enum';
import {ActiveUser} from "@/modules/auth/decorators/active-user.decorator";
import {CreateNotificationDto} from "@/modules/notifications/dto/create-notification.dto";
import {UsersService} from "@/modules/users/users.service";
import {MembershipsService} from "@/modules/memberships/memberships.service";
import {Roles} from "@/modules/auth/decorators/roles.decorator";
import {UserRole} from "@/modules/users/enums/user-role.enum";

@ApiTags('Notifications')
@Auth(AuthType.Bearer)
@Controller('notifications')
export class NotificationsController {
    constructor(
        private readonly notificationsService: NotificationsService,
        private readonly usersService: UsersService,
    private readonly membershipsService: MembershipsService
    ) {}

    @Get('/organizations/:organizationId')
    @ApiOperation({ summary: 'Get membership notifications for organizations membership' })
    @ApiPaginationQuery()
    @ApiParam({ name: 'organizationId', type: 'string', format: 'uuid', description: 'Organization UUID' })
    @ApiQuery({ name: 'unreadOnly', required: false, type: 'boolean' })
    @ApiQuery({ name: 'type', required: false, enum: NotificationType })
    @ApiQuery({ name: 'priority', required: false, enum: NotificationPriority })
    @RequiredMembershipRole(MembershipRole.MEMBER)
    async findMembershipNotifications(
        @Paginate() query: PaginateQuery,
        @CurrentMembership() membership: Membership,
        @Query('unreadOnly', new DefaultValuePipe(false), ParseBoolPipe) unreadOnly?: boolean,
        @Query('type') type?: NotificationType,
        @Query('priority') priority?: NotificationPriority,
    ): Promise<Paginated<Notification>> {
        return this.notificationsService.findNotifications(query, membership, {
            unreadOnly,
            type,
            priority,
        });
    }

    @Get('/user')
    @ApiOperation({ summary: 'Get user notifications' })
    @ApiPaginationQuery()
    @ApiQuery({ name: 'unreadOnly', required: false, type: 'boolean' })
    @ApiQuery({ name: 'type', required: false, enum: NotificationType })
    @ApiQuery({ name: 'priority', required: false, enum: NotificationPriority })
    async findUserNotifications(
        @Paginate() query: PaginateQuery,
        @ActiveUser() user: User,
        @Query('unreadOnly', new DefaultValuePipe(false), ParseBoolPipe) unreadOnly?: boolean,
        @Query('type') type?: NotificationType,
        @Query('priority') priority?: NotificationPriority,
    ): Promise<Paginated<Notification>> {
        return this.notificationsService.findNotifications(query, user, {
            unreadOnly,
            type,
            priority,
        });
    }

    @Patch('/organizations/:organizationId/:id/read')
    @RequiredMembershipRole(MembershipRole.MEMBER)
    @ApiParam({ name: 'organizationId', required: true, type: 'string' })
    @ApiOperation({ summary: 'Mark membership notification as read' })
    async markMembershipNotificationAsRead(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentMembership() membership: Membership,
    ) {
        return this.notificationsService.markAsRead(id, membership);
    }

    @Patch('/user/:id/read')
    @ApiOperation({ summary: 'Mark user notification as read' })
    async markUserNotificationAsRead(
        @Param('id', ParseUUIDPipe) id: string,
        @ActiveUser() user: User,
    ) {
        return this.notificationsService.markAsRead(id, user);
    }

    @Patch('/organizations/:organizationId/read-all')
    @RequiredMembershipRole(MembershipRole.MEMBER)
    @ApiOperation({ summary: 'Mark all membership notifications as read' })
    async markAllMembershipNotificationsAsRead(
        @CurrentMembership() membership: Membership,
    ) {
        return this.notificationsService.markAllAsRead(membership);
    }

    @Patch('/user/read-all')
    @ApiOperation({ summary: 'Mark all user notifications as read' })
    async markAllUserNotificationsAsRead(@ActiveUser() user: User) {
        return this.notificationsService.markAllAsRead(user);
    }

    @Delete('/memberships/:membershipId/:id')
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Delete membership notification' })
    async deleteMembershipNotification(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('membershipId') membershipId: string,
    ) {
        const membership = await this.membershipsService.findOne(membershipId);
        return this.notificationsService.delete(id, membership);
    }

    @Delete('/users/:userId/:id')
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Delete user notification' })
    async deleteUserNotification(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('userId', ParseUUIDPipe) userId: string,
    ) {
        const user = await this.usersService.findOne(userId);
        return this.notificationsService.delete(id, user);
    }

    @Post('/memberships/:membershipId')
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Create membership notification' })
    async createMembershipNotification(
        @Body() createNotificationDto: CreateNotificationDto,
        @Param('membershipId', ParseUUIDPipe) membershipId: string,
    ) {
        const membership: Membership = await this.membershipsService.findOne(membershipId);
        return this.notificationsService.createNotification(createNotificationDto, membership);
    }

    @Post('/user/:userId')
    @ApiOperation({ summary: 'Create user notification' })
    @Roles(UserRole.ADMIN)
    async createUserNotification(
        @Body() createNotificationDto: CreateNotificationDto,
        @Param('userId', ParseUUIDPipe) userId: string,
    ) {
        const user: User = await this.usersService.findOne(userId);
        return this.notificationsService.createNotification(createNotificationDto, user);
    }
}
