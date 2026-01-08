import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';

import { ActiveUserData } from '../../auth/interfaces/active-user.interface';
import { UsersService } from '../../users/users.service';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { Role } from '../enums/role.enum';
import { RbacService } from '../rbac.service';
import { Permission, RoleKey } from '../rbac.types';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
  roles?: RoleKey[];
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacService: RbacService,
    private readonly usersService: UsersService,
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

    const user = await this.usersService.findById(activeUser.userId);
    const role = user.role ?? Role.USER;
    const roleKey: RoleKey = `global:${role}`;

    const roles: RoleKey[] = [roleKey];
    request.roles = roles;

    if (!this.rbacService.hasAnyPermission(roles, permissions)) {
      throw new ForbiddenException(
        `Insufficient permissions. Required: ${permissions.join(' or ')}`,
      );
    }

    return true;
  }
}
