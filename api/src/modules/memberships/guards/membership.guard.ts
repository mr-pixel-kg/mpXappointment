import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { CalendarsService } from '@/modules/calendars/calendars.service';
import { REQUIRE_MEMBERSHIP_ROLE_KEY } from '../decorators/membership-role.decorator';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

@Injectable()
export class MembershipGuard implements CanActivate {
  private readonly roleHierarchy = {
    [MembershipRole.MEMBER]: 1,
    [MembershipRole.ADMIN]: 2,
    [MembershipRole.OWNER]: 3,
  };

  constructor(
    private readonly membershipsService: MembershipsService,
    private readonly calendarsService: CalendarsService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const { user, params } = request;

    if (!user?.id) return true;

    const requiredRole = this.reflector.getAllAndOverride<MembershipRole>(
      REQUIRE_MEMBERSHIP_ROLE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRole) return true;

    let organizationId: string;

    if (params.organizationId) {
      organizationId = params.organizationId;
    } else if (params.calendarId) {
      const calendar = await this.calendarsService.findOneWithOrganization(
        params.calendarId,
      );
      if (!calendar) throw new NotFoundException('Calendar not found');
      organizationId = calendar.organization.id;
    } else if (request.organization?.id) {
      organizationId = request.organization.id;
    } else {
      return true;
    }

    const membership = await this.membershipsService.findActiveMembership(
      user.id,
      organizationId,
    );

    if (!membership) {
      throw new ForbiddenException('Not a member of this organization');
    }

    const userLevel = this.roleHierarchy[membership.role];
    const requiredLevel = this.roleHierarchy[requiredRole];

    if (userLevel < requiredLevel) {
      throw new ForbiddenException(`Requires ${requiredRole} role or higher`);
    }

    request.membership = membership;
    return true;
  }
}
