import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthService } from './auth.service';
import { Auth } from './decorators/auth.decorator';
import { AuthType } from './enums/auth-type.enum';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { User } from '@/modules/users/entities/user.entity';
import { extractClientIp } from '@/common/utils/ip-extraction.util';

@Auth(AuthType.None)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-up')
  @HttpCode(HttpStatus.CREATED)
  async signUp(@Body() signUpDto: SignUpDto) {
    const user = await this.authService.signUp(signUpDto);

    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  @HttpCode(HttpStatus.OK)
  @Post('sign-in')
  async signIn(@Body() signInDto: SignInDto, @Req() request: Request) {
    const loginInfo = {
      ip: extractClientIp(request),
      userAgent: request.get('user-agent'),
    };

    return await this.authService.signIn(signInDto, loginInfo);
  }

  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return await this.authService.verifyEmail(verifyEmailDto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('request-password-reset')
  async requestPasswordReset(
    @Body() requestPasswordResetDto: RequestPasswordResetDto,
    @Req() request: Request,
  ) {
    const userAgent = request.get('user-agent');
    return await this.authService.requestPasswordReset(
      requestPasswordResetDto,
      userAgent,
    );
  }

  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(
    @Body() resetPasswordDto: ResetPasswordDto,
    @Req() request: Request,
  ) {
    const ipAddress = extractClientIp(request);
    return await this.authService.resetPassword(resetPasswordDto, ipAddress);
  }

  @HttpCode(HttpStatus.OK)
  @Auth(AuthType.Bearer)
  @Get('me')
  getCurrentUser(@ActiveUser() activeUser: User) {
    return {
      id: activeUser.id,
      profilePicture: activeUser.profilePicture,
      firstName: activeUser.firstName,
      lastName: activeUser.lastName,
      email: activeUser.email,
      role: activeUser.role,
      emailVerified: activeUser.emailVerified,
    };
  }
}
