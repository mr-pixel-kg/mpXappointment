import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Membership } from '@/modules/memberships/entities/membership.entity';

export const CurrentMembership = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Membership => {
    const request = ctx.switchToHttp().getRequest();
    return request.membership;
  },
);
