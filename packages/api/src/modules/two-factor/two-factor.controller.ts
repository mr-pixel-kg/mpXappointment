import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { BackupCodesResponseDto } from './dto/backup-codes-response.dto';
import { Disable2faDto } from './dto/disable-2fa.dto';
import { RegenerateBackupCodesDto } from './dto/regenerate-backup-codes.dto';
import { SetupEmailResponseDto } from './dto/setup-email-response.dto';
import { SetupTotpResponseDto } from './dto/setup-totp-response.dto';
import { TwoFactorStatusResponseDto } from './dto/two-factor-status-response.dto';
import { VerifyEmail2faSetupDto } from './dto/verify-email-2fa-setup.dto';
import { VerifyTotpSetupDto } from './dto/verify-totp-setup.dto';
import { MessageResponseDto } from '../auth/dto/auth-response.dto';
import { TwoFactorService } from './two-factor.service';

@ApiTags('Two-Factor Authentication')
@ApiBearerAuth('access_token')
@Controller('auth/2fa')
export class TwoFactorController {
  constructor(private readonly twoFactorService: TwoFactorService) {}

  @Post('setup/totp')
  @ApiOperation({ summary: 'Setup TOTP' })
  @ApiResponse({ status: 201, description: 'TOTP secret generated', type: SetupTotpResponseDto })
  @ApiResponse({ status: 400, description: 'Two-factor already enabled' })
  async setupTotp(@ActiveUser() activeUser: ActiveUserData): Promise<SetupTotpResponseDto> {
    return this.twoFactorService.setupTotp(activeUser.userId);
  }

  @Post('setup/totp/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify TOTP Setup' })
  @ApiResponse({ status: 200, description: 'TOTP setup verified', type: BackupCodesResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid TOTP code' })
  async verifyTotpSetup(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: VerifyTotpSetupDto,
  ): Promise<BackupCodesResponseDto> {
    const backupCodes = await this.twoFactorService.verifyTotpSetup(
      activeUser.userId,
      dto.setupToken,
      dto.code,
    );
    return { backupCodes };
  }

  @Post('setup/email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Setup Email 2FA' })
  @ApiResponse({
    status: 200,
    description: 'Verification code sent to email',
    type: SetupEmailResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Two-factor already enabled' })
  async setupEmail(@ActiveUser() activeUser: ActiveUserData): Promise<SetupEmailResponseDto> {
    const { setupToken } = await this.twoFactorService.setupEmail(activeUser.userId);
    return { setupToken, message: 'Verification code sent to your email.' };
  }

  @Post('setup/email/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify Email 2FA Setup' })
  @ApiResponse({
    status: 200,
    description: 'Email 2FA setup verified',
    type: BackupCodesResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid verification code' })
  async verifyEmailSetup(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: VerifyEmail2faSetupDto,
  ): Promise<BackupCodesResponseDto> {
    const backupCodes = await this.twoFactorService.verifyEmailSetup(
      activeUser.userId,
      dto.setupToken,
      dto.code,
    );
    return { backupCodes };
  }

  @Get('status')
  @ApiOperation({ summary: 'Get 2FA Status' })
  @ApiResponse({ status: 200, description: 'Two-factor status', type: TwoFactorStatusResponseDto })
  async getStatus(@ActiveUser() activeUser: ActiveUserData): Promise<TwoFactorStatusResponseDto> {
    return this.twoFactorService.getStatus(activeUser.userId);
  }

  @Post('disable')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable 2FA' })
  @ApiResponse({ status: 200, description: 'Two-factor disabled', type: MessageResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid password' })
  async disable(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: Disable2faDto,
  ): Promise<MessageResponseDto> {
    await this.twoFactorService.disable(activeUser.userId, dto.password);
    return { message: 'Two-factor authentication has been disabled.' };
  }

  @Post('backup-codes/regenerate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Regenerate Backup Codes' })
  @ApiResponse({
    status: 200,
    description: 'Backup codes regenerated',
    type: BackupCodesResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid password' })
  async regenerateBackupCodes(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: RegenerateBackupCodesDto,
  ): Promise<BackupCodesResponseDto> {
    const backupCodes = await this.twoFactorService.regenerateBackupCodes(
      activeUser.userId,
      dto.password,
    );
    return { backupCodes };
  }
}
