import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OrganizationsService } from '@/module/organizations/organizations.service';
import { User } from '@/module/users/entities/user.entity';

@Injectable()
export class OrganizationMembershipGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly organizationsService: OrganizationsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user: User = request.user;
    if (request.params.orgId) {
      const orgId = await new ParseUUIDPipe().transform(request.params.orgId, {
        type: 'param',
        data: 'orgId',
      });
      if (!user) {
        throw new ForbiddenException('User not authenticated');
      }

      const membership = await this.organizationsService.getMembershipByUserId(
        orgId,
        user.id,
      );

      if (!membership) {
        throw new ForbiddenException('User is not part of this organization');
      }
    }

    return true;
  }
}
