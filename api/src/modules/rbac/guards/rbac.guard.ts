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

import { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { Membership } from '../../memberships/entities/membership.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { UsersService } from '../../users/users.service';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { Role } from '../enums/role.enum';
import { RbacService } from '../rbac.service';
import { Permission, RoleKey } from '../rbac.types';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
  roles?: RoleKey[];
  organization?: Organization;
  membership?: Membership;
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
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const permissions = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);

    if (!permissions?.length) {
      return true;
    }

    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const activeUser = request.user;

    if (!activeUser?.userId) {
      throw new ForbiddenException('Authentication required');
    }

    const roles: RoleKey[] = [];

    const hasOrgPermission = permissions.some((p) => (p as string).startsWith('organization:'));

    if (hasOrgPermission) {
      const orgId = request.params.id;
      if (!orgId) {
        throw new ForbiddenException('Organization context required');
      }

      const organization = await this.organizationRepository.findOne({
        where: { id: orgId },
      });
      if (!organization) {
        throw new NotFoundException('Organization not found');
      }

      const membership = await this.membershipRepository.findOne({
        where: { userId: activeUser.userId, organizationId: organization.id },
      });
      if (!membership) {
        throw new ForbiddenException('You are not a member of this organization');
      }

      request.organization = organization;
      request.membership = membership;

      roles.push(`organization:${membership.role}` as RoleKey);
    } else {
      const user = await this.usersService.findById(activeUser.userId);
      const role = user.role ?? Role.USER;
      roles.push(`global:${role}` as RoleKey);
    }

    request.roles = roles;

    if (!this.rbacService.hasAnyPermission(roles, permissions)) {
      throw new ForbiddenException(
        `Insufficient permissions. Required: ${permissions.join(' or ')}`,
      );
    }

    return true;
  }
}
