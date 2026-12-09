import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { Verify2faDto } from '../two-factor/dto/verify-2fa.dto';
import { AuthService } from './auth.service';
import { ActiveUser } from './decorators/active-user.decorator';
import { Public } from './decorators/public.decorator';
import { GetRequestMetadata } from './decorators/request-metadata.decorator';
import { AuthResponseDto, MessageResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ImpersonationStatusDto } from './dto/impersonation-status.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { JwtRefreshAuthGuard } from './guards/jwt-refresh-auth.guard';
import type { ActiveUserData } from './interfaces/active-user.interface';
import type { RequestMetadata } from '../sessions/interfaces/request-metadata.interface';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @Public()
  @ApiOperation({ summary: 'Register' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    type: MessageResponseDto,
  })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async register(
    @Body() dto: RegisterDto,
    @GetRequestMetadata() metadata: RequestMetadata,
  ): Promise<MessageResponseDto> {
    return this.authService.register(dto, metadata);
  }

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login' })
  @ApiResponse({ status: 200, description: 'Login successful', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() dto: LoginDto,
    @GetRequestMetadata() metadata: RequestMetadata,
  ): Promise<AuthResponseDto> {
    return this.authService.login(dto, metadata);
  }

  @Post('2fa/verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify 2FA' })
  @ApiResponse({ status: 200, description: '2FA verified, login complete', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired challenge' })
  async verify2fa(
    @Body() dto: Verify2faDto,
    @GetRequestMetadata() metadata: RequestMetadata,
  ): Promise<AuthResponseDto> {
    return this.authService.completeTwoFactorLogin(
      dto.challengeToken,
      dto.code,
      dto.method,
      dto.rememberDevice ?? false,
      metadata,
    );
  }

  @Post('refresh')
  @Public()
  @UseGuards(JwtRefreshAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('refresh_token')
  @ApiOperation({ summary: 'Refresh Token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully', type: AuthResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@ActiveUser() activeUser: ActiveUserData): Promise<AuthResponseDto> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    return this.authService.refresh(activeUser.userId, activeUser.sessionId);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access_token')
  @ApiOperation({ summary: 'Logout' })
  @ApiResponse({ status: 204, description: 'Logged out successfully' })
  async logout(@ActiveUser() activeUser: ActiveUserData): Promise<void> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    await this.authService.logout(activeUser.sessionId);
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('access_token')
  @ApiOperation({ summary: 'Logout All' })
  @ApiResponse({ status: 204, description: 'All other sessions logged out' })
  async logoutAll(@ActiveUser() activeUser: ActiveUserData): Promise<void> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    await this.authService.logoutAll(activeUser.userId, activeUser.sessionId);
  }

  @Post('impersonate/:userId')
  @RequirePermissions(['global:users.impersonate'])
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access_token')
  @ApiOperation({ summary: 'Impersonate User' })
  @ApiResponse({ status: 200, description: 'Impersonation started', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'Self or nested impersonation' })
  @ApiResponse({ status: 403, description: 'Target is an administrator' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async impersonate(
    @ActiveUser() activeUser: ActiveUserData,
    @Param('userId', ParseUUIDPipe) userId: string,
    @GetRequestMetadata() metadata: RequestMetadata,
  ): Promise<AuthResponseDto> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    return this.authService.impersonate(activeUser.userId, activeUser.sessionId, userId, metadata);
  }

  @Get('impersonation')
  @ApiBearerAuth('access_token')
  @ApiOperation({ summary: 'Impersonation Status' })
  @ApiResponse({ status: 200, type: ImpersonationStatusDto })
  async impersonationStatus(
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<ImpersonationStatusDto> {
    if (!activeUser.sessionId) {
      return { active: false, impersonator: null, expiresAt: null };
    }
    return this.authService.getImpersonationStatus(activeUser.sessionId);
  }

  @Post('impersonation/stop')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access_token')
  @ApiOperation({ summary: 'Stop Impersonation' })
  @ApiResponse({ status: 200, description: 'Returned to original session', type: AuthResponseDto })
  @ApiResponse({ status: 400, description: 'No active impersonation' })
  @ApiResponse({ status: 401, description: 'Original session no longer valid' })
  async stopImpersonation(@ActiveUser() activeUser: ActiveUserData): Promise<AuthResponseDto> {
    if (!activeUser.sessionId) {
      throw new UnauthorizedException('Session required');
    }
    return this.authService.stopImpersonation(activeUser.sessionId);
  }

  @Post('verify-email')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Email' })
  @ApiResponse({
    status: 200,
    description: 'Email verified successfully',
    type: MessageResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Invalid or expired token' })
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<MessageResponseDto> {
    return this.authService.verifyEmail(dto);
  }

  @Post('resend-verification')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend Verification' })
  @ApiResponse({
    status: 200,
    description: 'Verification email sent if account exists',
    type: MessageResponseDto,
  })
  async resendVerification(@Body() dto: ResendVerificationDto): Promise<MessageResponseDto> {
    return this.authService.resendVerification(dto);
  }

  @Post('forgot-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Forgot Password' })
  @ApiResponse({
    status: 200,
    description: 'Password reset email sent if account exists',
    type: MessageResponseDto,
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto): Promise<MessageResponseDto> {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset Password' })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully',
    type: MessageResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Invalid or expired token' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResponseDto> {
    return this.authService.resetPassword(dto);
  }
}
