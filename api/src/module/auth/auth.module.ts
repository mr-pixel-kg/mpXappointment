import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

import { ConfigService } from '@nestjs/config';
import { UsersModule } from '@/module/users/users.module';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '@/module/auth/strategy/jwt.strategy';
import { OrganizationsModule } from '@/module/organizations/organizations.module';
import { OrganizationMembershipGuard } from '@/module/auth/guard/organization-membership.guard';
import { MembersModule } from '@/module/members/members.module';

@Module({
  imports: [
    UsersModule,
    OrganizationsModule,
    MembersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
        signOptions: { expiresIn: configService.get<string>('jwt.expiresIn') },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, OrganizationMembershipGuard],
  exports: [AuthService],
})
export class AuthModule {}
