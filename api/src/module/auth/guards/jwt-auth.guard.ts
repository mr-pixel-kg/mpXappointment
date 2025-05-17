import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { User } from '@/module/users/entities/user.entity';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = User>(
    _err: unknown,
    user: TUser,
    _info: any,
    _context: ExecutionContext,
    _status?: any,
  ): TUser | null {
    return user || null;
  }
}
