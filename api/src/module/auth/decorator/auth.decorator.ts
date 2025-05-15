import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guard/jwt-auth.guard';
import { RolesGuard } from '@/module/auth/guard/roles.guard';
import type { Role, User } from '@/module/users/entities/user.entity';
import { OrganizationMembershipGuard } from '@/module/auth/guard/organization-membership.guard';

export function Auth(...roles: (keyof typeof Role)[]) {
  return applyDecorators(
    SetMetadata('roles', roles),
    UseGuards(JwtAuthGuard, RolesGuard, OrganizationMembershipGuard),
    ApiBearerAuth('token'),
  );
}

export const GetUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): User | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: User }>();
    return request.user;
  },
);
