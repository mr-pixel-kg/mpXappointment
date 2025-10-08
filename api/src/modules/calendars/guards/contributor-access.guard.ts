import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  ContributorRole,
  Contributor,
} from '@/modules/calendars/entities/contributor.entity';
import { CalendarsService } from '@/modules/calendars/calendars.service';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { REQUIRE_CONTRIBUTOR_ROLE_KEY } from '@/modules/calendars/decorators/contributor-role.decorator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

@Injectable()
export class ContributorAccessGuard implements CanActivate {
  private readonly roleHierarchy = {
    [ContributorRole.SPECTATOR]: 0,
    [ContributorRole.CONTRIBUTOR]: 1,
    [ContributorRole.MANAGER]: 2,
    [ContributorRole.CREATOR]: 3,
  };

  constructor(
    private readonly reflector: Reflector,
    private readonly calendarsService: CalendarsService,
    private readonly membershipsService: MembershipsService,
    @InjectRepository(Contributor)
    private readonly contributorRepository: Repository<Contributor>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const { user, params } = request;

    const calendarId = params.calendarId;
    if (!calendarId) return true;

    const calendar =
      await this.calendarsService.findOneWithOrganization(calendarId);
    if (!calendar) throw new NotFoundException('Calendar not found');

    request.calendar = calendar;

    const requiredRole = this.reflector.getAllAndOverride<ContributorRole>(
      REQUIRE_CONTRIBUTOR_ROLE_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRole || !user?.id) return true;

    const membership = await this.membershipsService.findActiveMembership(
      user.id,
      calendar.organization.id,
    );

    if (!membership) {
      throw new ForbiddenException('No membership for organization');
    }

    const contributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendar.id },
        membership: { id: membership.id },
      },
      relations: ['calendar', 'membership', 'membership.user'],
    });

    let effectiveRole: ContributorRole | null = null;

    if (contributor) {
      effectiveRole = contributor.role ?? ContributorRole.CONTRIBUTOR;
    } else {
      const isOwnerOrAdmin = [
        MembershipRole.OWNER,
        MembershipRole.ADMIN,
      ].includes(membership.role);

      if (isOwnerOrAdmin) {
        effectiveRole = ContributorRole.SPECTATOR;
      } else if (calendar.isPublic) {
        effectiveRole = ContributorRole.SPECTATOR;
      }
    }

    if (!effectiveRole) {
      throw new ForbiddenException('Not a contributor of this calendar');
    }

    const userLevel = this.roleHierarchy[effectiveRole];
    const requiredLevel = this.roleHierarchy[requiredRole];

    if (userLevel < requiredLevel) {
      throw new ForbiddenException(`Requires ${requiredRole} role or higher`);
    }

    request.contributor = contributor || null;
    return true;
  }
}
