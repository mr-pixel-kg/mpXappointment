import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { EmailVerificationToken } from '@/modules/users/entities/email-verification-token.entity';
import { PasswordResetToken } from '@/modules/users/entities/password-reset-token.entity';
import { UserLoginHistory } from '@/modules/users/entities/user-login-history.entity';
import { HashingService } from '@/modules/auth/hashing/hashing.service';
import { BcryptService } from '@/modules/auth/hashing/bcrypt.service';
import { CryptoService } from './crypto/crypto.service';
import { GeolocationService } from './geolocation/geolocation.service';
import { DeviceParserService } from './utils/device-parser.service';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from '@/modules/auth/guards/auth.guard';
import { RoleGuard } from '@/modules/auth/guards/role.guard';
import { AccessTokenGuard } from '@/modules/auth/guards/access-token.guard';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      EmailVerificationToken,
      PasswordResetToken,
      UserLoginHistory,
    ]),
    JwtModule,
    ConfigModule,
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: HashingService,
      useClass: BcryptService,
    },
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RoleGuard },
    AccessTokenGuard,
    AuthService,
    CryptoService,
    GeolocationService,
    DeviceParserService,
  ],
  exports: [AccessTokenGuard, AuthService],
})
export class AuthModule {}
