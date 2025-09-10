import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import { User } from '@/modules/users/entities/user.entity';

export const ActiveUser = createParamDecorator(
  (field: keyof User | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: User = request['user'];
    return field ? user?.[field] : user;
  },
);
