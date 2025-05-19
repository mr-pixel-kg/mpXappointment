import {
  applyDecorators,
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ResourcesGuard } from '../guards/resources.guard';
import { Role } from '@/module/users/entities/user.entity';

export const ROLES_KEY = 'roles';
export const RESOURCE_REQUIREMENTS_KEY = 'resource_requirements';

export interface ResourceRequirement {
  param: string;
  type: 'organization' | 'calendar' | 'timeSegment';
  required?: boolean;
  ownershipRequired?: boolean;
  membershipRequired?: boolean;
}

/**
 * Authentication decorator
 *
 * @param roles - Required roles for the endpoint
 * @param resourceRequirements - Resources to load and check access for
 */
export function Auth(
  roles: Role[] = [],
  resourceRequirements: ResourceRequirement[] = [],
) {
  const decorators = [
    SetMetadata(ROLES_KEY, roles),
    SetMetadata(RESOURCE_REQUIREMENTS_KEY, resourceRequirements),
    UseGuards(JwtAuthGuard, RolesGuard, ResourcesGuard),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
  ];

  if (roles.length > 0) {
    decorators.push(ApiBearerAuth('token'));
  }

  return applyDecorators(...decorators);
}

export const GetUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException(
        'User not authenticated and not found when trying to get user',
      );
    }
    return user;
  },
);
