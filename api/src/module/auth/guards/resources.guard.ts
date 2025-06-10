import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  Inject,
  forwardRef,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../types/auth.types';
import {
  RESOURCE_REQUIREMENTS_KEY,
  ResourceRequirement,
} from '../decorators/auth.decorator';
import { OrganizationsService } from '@/module/organizations/organizations.service';
import { CalendarsService } from '@/module/calendars/calendars.service';
import { TimeSegmentsService } from '@/module/time-segments/time-segments.service';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { TimeSegment } from '@/module/time-segments/entities/time-segment.entity';
import { isUUID } from 'class-validator';

@Injectable()
export class ResourcesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(forwardRef(() => OrganizationsService))
    private readonly organizationsService: OrganizationsService,
    @Inject(forwardRef(() => CalendarsService))
    private readonly calendarsService: CalendarsService,
    @Inject(forwardRef(() => TimeSegmentsService))
    private readonly timeSegmentsService: TimeSegmentsService,
  ) {}

  private async loadOrganization(id: string) {
    const organization = await this.organizationsService.findById(id);
    if (!organization)
      throw new NotFoundException(`Organization with id ${id} not found`);
    return organization;
  }

  private async loadCalendar(id: string) {
    const calendar = await this.calendarsService.findById(id);
    if (!calendar)
      throw new NotFoundException(`Calendar with id ${id} not found`);
    return calendar;
  }

  private async loadTimeSegment(id: string) {
    const timeSegment = await this.timeSegmentsService.findById(id);
    if (!timeSegment)
      throw new NotFoundException(`Time segment with id ${id} not found`);
    return timeSegment;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const resourceRequirements = this.reflector.getAllAndOverride<
      ResourceRequirement[]
    >(RESOURCE_REQUIREMENTS_KEY, [context.getHandler(), context.getClass()]);
    if (!resourceRequirements?.length) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    request.resources = {};
    const { user, params } = request;

    for (const requirement of resourceRequirements) {
      const paramValue = params[requirement.param];
      if (!paramValue && requirement.required)
        throw new NotFoundException(
          `Missing required param ${requirement.param}`,
        );
      if (!isUUID(paramValue)) {
        throw new BadRequestException(
          `Invalid UUID format for parameter "${requirement.param}": ${paramValue}`,
        );
      }

      let resource: Organization | Calendar | TimeSegment;

      if (requirement.type === 'organization') {
        resource = await this.loadOrganization(paramValue);

        if (requirement.membershipRequired) {
          const isMember = await this.organizationsService.checkUserMembership(
            resource.id,
            user.id,
          );
          if (!isMember) {
            throw new ForbiddenException(
              'User is not a member of this organization',
            );
          }
        }

        if (requirement.ownershipRequired) {
          const isOwner =
            resource.createdBy && user.id === resource.createdBy.id;
          if (!isOwner) {
            throw new ForbiddenException('User does not own this organization');
          }
        }
      } else if (requirement.type === 'calendar') {
        const calendar = await this.loadCalendar(paramValue);

        if (user) {
          if (!calendar.isPublic) {
            const isOwner =
              calendar.createdBy && user.id === calendar.createdBy.id;

            const hasAccess = await this.calendarsService.hasCalendarAccess(
              calendar.id,
              user.id,
            );

            const isAdmin = await this.organizationsService.checkUserAdmin(
              calendar.organization.id,
              user.id,
            );

            if (!isOwner && !hasAccess && !isAdmin) {
              throw new ForbiddenException('Access to this calendar is denied');
            }
          } else {
            const sameOrg = await this.organizationsService.checkUserMembership(
              calendar.organization.id,
              user.id,
            );
            if (!sameOrg) {
              throw new ForbiddenException(
                "User must be a member of the calendar's organization",
              );
            }
          }
        }

        resource = calendar;
      } else if (requirement.type === 'timeSegment') {
        resource = await this.loadTimeSegment(paramValue);
      } else {
        throw new NotFoundException(`Unknown resource type`);
      }

      request.resources[requirement.type] = resource;
    }

    return true;
  }
}
