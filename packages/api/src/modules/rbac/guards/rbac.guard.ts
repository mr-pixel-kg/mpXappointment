import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { FormRole } from '../../../common/enums/form-role.enum';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';
import { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarMember } from '../../calendars/entities/calendar-member.entity';
import { Form } from '../../forms/entities/form.entity';
import { FormMember } from '../../forms/entities/form-member.entity';
import { Membership } from '../../memberships/entities/membership.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { UsersService } from '../../users/users.service';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { Role } from '../enums/role.enum';
import { OrganizationAccess, resolveEffectiveRole } from '../effective-role';
import { RbacService } from '../rbac.service';
import { Permission, RoleKey } from '../rbac.types';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
  roles?: RoleKey[];
  organization?: Organization;
  membership?: Membership | null;
  calendar?: Calendar;
  calendarMember?: CalendarMember | null;
  form?: Form;
  formMember?: FormMember | null;
  formAccessRole?: FormRole;
  calendarAccessRole?: CalendarRole;
  organizationAccess?: OrganizationAccess;
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
    private readonly usersService: UsersService,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(CalendarMember)
    private readonly calendarMemberRepository: Repository<CalendarMember>,
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    @InjectRepository(FormMember)
    private readonly formMemberRepository: Repository<FormMember>,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const permissions = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const activeUser = request.user;
    const isApiKeyRequest = !!activeUser?.apiKeyScopes;

    if (!permissions?.length) {
      if (isApiKeyRequest) {
        throw new ForbiddenException('API keys are not permitted to access this resource');
      }
      return true;
    }

    if (!activeUser?.userId) {
      throw new ForbiddenException('Authentication required');
    }

    const user = await this.usersService.findById(activeUser.userId);
    const isGlobalAdmin = user.role === Role.ADMIN;

    const roles: RoleKey[] = [];

    const hasCalendarPermission = permissions.some((p) => (p as string).startsWith('calendar:'));
    const hasFormPermission = permissions.some((p) => (p as string).startsWith('form:'));
    const hasOrgPermission = permissions.some((p) => (p as string).startsWith('organization:'));

    if (hasCalendarPermission) {
      const calendarIdParam = request.params.calendarId;
      const calendarId = Array.isArray(calendarIdParam) ? calendarIdParam[0] : calendarIdParam;
      if (!calendarId) {
        throw new ForbiddenException('Calendar context required');
      }

      const calendar = await this.calendarRepository.findOne({
        where: { id: calendarId },
        relations: ['organization', 'tags', 'tags.tag'],
      });
      if (!calendar) {
        throw new NotFoundException('Calendar not found');
      }

      this.assertBelongsToRequestedOrganization(
        request,
        calendar.organization?.id,
        'Calendar not found',
      );

      const calendarMember = await this.calendarMemberRepository
        .createQueryBuilder('member')
        .where('member.calendarId = :calendarId', { calendarId })
        .andWhere('member.userId = :userId', { userId: activeUser.userId })
        .getOne();

      const calendarMembership = await this.findMembership(
        activeUser.userId,
        calendar.organization.id,
      );
      const calendarAccessRole = resolveEffectiveRole(CalendarRole, {
        isGlobalAdmin,
        memberRole: calendarMember?.role ?? null,
        orgRole: calendarMembership?.role ?? null,
        orgVisible: calendar.visibility === CalendarVisibility.ORGANIZATION,
      });

      if (!calendarAccessRole) {
        throw new ForbiddenException('You do not have access to this calendar');
      }

      request.calendar = calendar;
      request.calendarMember = calendarMember;
      request.calendarAccessRole = calendarAccessRole;
      roles.push(isGlobalAdmin ? 'global:admin' : (`calendar:${calendarAccessRole}` as RoleKey));
    } else if (hasFormPermission) {
      const formIdParam = request.params.formId;
      const formId = Array.isArray(formIdParam) ? formIdParam[0] : formIdParam;
      if (!formId) {
        throw new ForbiddenException('Form context required');
      }

      const form = await this.formRepository.findOne({
        where: { id: formId },
        relations: ['organization', 'tags', 'tags.tag'],
      });
      if (!form) {
        throw new NotFoundException('Form not found');
      }

      this.assertBelongsToRequestedOrganization(request, form.organization?.id, 'Form not found');

      const formMember = await this.formMemberRepository
        .createQueryBuilder('member')
        .where('member.formId = :formId', { formId })
        .andWhere('member.userId = :userId', { userId: activeUser.userId })
        .getOne();

      const formMembership = await this.findMembership(activeUser.userId, form.organization.id);
      const formAccessRole = resolveEffectiveRole(FormRole, {
        isGlobalAdmin,
        memberRole: formMember?.role ?? null,
        orgRole: formMembership?.role ?? null,
        orgVisible: form.visibility === FormVisibility.ORGANIZATION,
      });

      if (!formAccessRole) {
        throw new ForbiddenException('You do not have access to this form');
      }

      request.form = form;
      request.formMember = formMember;
      request.formAccessRole = formAccessRole;
      roles.push(isGlobalAdmin ? 'global:admin' : (`form:${formAccessRole}` as RoleKey));
    } else if (hasOrgPermission) {
      const orgIdParam = request.params.organizationId;
      const orgId = Array.isArray(orgIdParam) ? orgIdParam[0] : orgIdParam;
      if (!orgId) {
        throw new ForbiddenException('Organization context required');
      }

      const organization = await this.organizationRepository.findOne({
        where: { id: orgId },
      });
      if (!organization) {
        throw new NotFoundException('Organization not found');
      }

      request.organization = organization;

      const membership = await this.membershipRepository.findOne({
        where: {
          user: { id: activeUser.userId },
          organization: { id: organization.id },
        },
        relations: ['user', 'organization'],
      });

      request.membership = membership ?? null;
      request.organizationAccess = {
        isGlobalAdmin,
        orgRole: membership?.role ?? null,
      };

      if (isGlobalAdmin) {
        roles.push('global:admin');
      }

      if (membership) {
        roles.push(`organization:${membership.role}` as RoleKey);
      } else if (!isGlobalAdmin) {
        throw new ForbiddenException('You are not a member of this organization');
      }
    } else {
      const role = user.role ?? Role.USER;
      roles.push(`global:${role}` as RoleKey);
    }

    request.roles = roles;

    if (!this.rbacService.hasAnyPermission(roles, permissions)) {
      throw new ForbiddenException(
        `Insufficient permissions. Required: ${permissions.join(' or ')}`,
      );
    }

    const apiKeyScopes = activeUser.apiKeyScopes;
    if (apiKeyScopes) {
      if (permissions.some((permission) => (permission as string).startsWith('global:'))) {
        throw new ForbiddenException('API keys are not permitted to perform global actions');
      }

      const orgIdParam = request.params.organizationId;
      const routeOrgId = Array.isArray(orgIdParam) ? orgIdParam[0] : orgIdParam;

      if (activeUser.apiKeyOrganizationId && routeOrgId !== activeUser.apiKeyOrganizationId) {
        throw new ForbiddenException('API key is not authorized for this organization');
      }

      const scopeSet = new Set<string>(apiKeyScopes as string[]);
      const inScope = permissions.some((permission) => scopeSet.has(permission));
      if (!inScope) {
        throw new ForbiddenException('API key scope does not permit this action');
      }
    }

    return true;
  }

  private findMembership(userId: string, organizationId: string): Promise<Membership | null> {
    return this.membershipRepository.findOne({
      where: {
        user: { id: userId },
        organization: { id: organizationId },
      },
    });
  }

  private assertBelongsToRequestedOrganization(
    request: AuthenticatedRequest,
    ownerOrganizationId: string | undefined,
    notFoundMessage: string,
  ): void {
    const param = request.params.organizationId;
    const requestedOrganizationId = Array.isArray(param) ? param[0] : param;

    if (!requestedOrganizationId) {
      return;
    }

    if (ownerOrganizationId !== requestedOrganizationId) {
      throw new NotFoundException(notFoundMessage);
    }
  }
}
