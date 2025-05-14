import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { User } from "@/module/user/entity/user.entity";
import { ExecutionContext } from '@nestjs/common';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = User>(err: unknown, user: TUser, info: any, context: ExecutionContext, status?: any): TUser | null {
    return user || null;
  }
}
