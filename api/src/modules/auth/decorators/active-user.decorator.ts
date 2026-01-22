import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { ActiveUserData } from '../interfaces/active-user.interface';

interface AuthenticatedRequest extends Request {
  user?: ActiveUserData;
}

export const ActiveUser = createParamDecorator(
  (field: keyof ActiveUserData | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    return field ? user?.[field] : user;
  },
);
