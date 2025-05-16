import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '@/module/users/entities/user.entity';
import { MembersService } from '@/module/members/members.service';

@Injectable()
export class OrganizationMembershipGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly membersService: MembersService,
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

      const membership = await this.membersService.getMembershipByUserId(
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
