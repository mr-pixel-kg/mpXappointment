import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../types/auth.types';
import { ROLES_KEY } from '../decorators/auth.decorator';
import { Role } from '@/module/users/entities/user.entity';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  private hasPriority(role: Role, requiredRoles: Role[]): boolean {
    const rolePriority = Object.values(Role);
    const userPriority = rolePriority.indexOf(role);

    return requiredRoles.some((requiredRole) => {
      const requiredPriority = rolePriority.indexOf(requiredRole);
      return userPriority <= requiredPriority;
    });
  }

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user) {
      throw new UnauthorizedException('User not authenticated');
    }
    if (this.hasPriority(user.role, requiredRoles)) {
      return true;
    }

    throw new ForbiddenException(
      `Required role: ${requiredRoles.join(' or ')}`,
    );
  }
}
