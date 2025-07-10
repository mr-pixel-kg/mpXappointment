import {Controller, Get, Param, Patch, Query} from '@nestjs/common';
import {NotificationsService} from './notifications.service';
import {ApiOperation, ApiParam, ApiTags} from '@nestjs/swagger';
import {Notification} from './entities/notification.entity';
import {CurrentOrganization} from '@/modules/organizations/decorators/current-organization.decorator';
import {Organization} from '@/modules/organizations/entities/organization.entity';
import {ApiPaginationQuery} from '@/common/decorators/api-pagination-query.decorator';
import {RequiredMembershipRole} from '@/modules/memberships/decorators/membership-role.decorator';
import {MembershipRole} from '@/modules/memberships/enums/membership-role.enum';
import {Paginate, Paginated, PaginateQuery} from "nestjs-paginate";
import {CurrentMembership} from "@/modules/memberships/decorators/current-membership.decorator";
import {Membership} from "@/modules/memberships/entities/membership.entity";
import {Auth} from "@/modules/auth/decorators/auth.decorator";
import {AuthType} from "@/modules/auth/enums/auth-type.enum";


@ApiTags('Notifications')
@Auth(AuthType.Bearer)
@Controller('notifications')
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) {}

    @Get('/organizations/:organizationId')
    @ApiOperation({ summary: 'Get all notifications for current organization' })
    @ApiPaginationQuery()
    @ApiParam({
        name: 'organizationId',
        type: 'string',
        format: 'uuid',
        description: 'Organization UUID',
        required: true,
    })
    @RequiredMembershipRole(MembershipRole.MEMBER)
    async findAll(
        @Paginate() query: PaginateQuery,
        @CurrentOrganization() organization: Organization,
        @CurrentMembership() membership: Membership,
        @Query('readFilter') readFilter?: boolean,
    ): Promise<Paginated<Notification>> {
        return this.notificationsService.findAll(query, organization, membership, readFilter);
    }

    @Patch('/organizations/:organizationId/:id/read')
    @RequiredMembershipRole(MembershipRole.MEMBER)
    @ApiOperation({ summary: 'Mark a single notification as read' })
    async markAsRead(
        @Param('id') id: string,
        @Param('organizationId') organizationId: string,
        @CurrentMembership() membership: Membership,
    ): Promise<Notification> {
        return this.notificationsService.markAsRead(id, membership);
    }

}
