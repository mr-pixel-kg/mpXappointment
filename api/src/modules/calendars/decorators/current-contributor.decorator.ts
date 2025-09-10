import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';

export const CurrentContributor = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Contributor => {
    const request = ctx.switchToHttp().getRequest();
    return request.contributor;
  },
);
