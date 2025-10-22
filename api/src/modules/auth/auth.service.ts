import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { EmailVerificationToken } from '@/modules/users/entities/email-verification-token.entity';
import { PasswordResetToken } from '@/modules/users/entities/password-reset-token.entity';
import {
  UserLoginHistory,
  LoginStatus,
} from '@/modules/users/entities/user-login-history.entity';
import { Repository } from 'typeorm';
import { HashingService } from './hashing/hashing.service';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigType } from '@nestjs/config';
import jwtConfig from '@/config/jwt.config';
import { MailService } from '@/mail/mail.service';
import { CryptoService } from './crypto/crypto.service';
import { GeolocationService } from './geolocation/geolocation.service';
import { DeviceParserService } from './utils/device-parser.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    @InjectRepository(EmailVerificationToken)
    private readonly emailVerificationTokenRepository: Repository<EmailVerificationToken>,
    @InjectRepository(PasswordResetToken)
    private readonly passwordResetTokenRepository: Repository<PasswordResetToken>,
    @InjectRepository(UserLoginHistory)
    private readonly userLoginHistoryRepository: Repository<UserLoginHistory>,
    private readonly hashingService: HashingService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly cryptoService: CryptoService,
    private readonly geolocationService: GeolocationService,
    private readonly deviceParserService: DeviceParserService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
  ) {}

  async signUp(signUpDto: SignUpDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { email: signUpDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User already exists');
    }

    const user = {
      ...signUpDto,
      emailVerified: false,
    };
    user.password = await this.hashingService.hash(user.password);
    const savedUser = await this.userRepository.save(user);

    const verificationToken = this.cryptoService.generateVerificationToken();
    const emailToken = this.emailVerificationTokenRepository.create({
      user: savedUser,
      token: this.cryptoService.hashToken(verificationToken),
      expiresAt: this.cryptoService.generateTokenExpiry(24), // 24 hours
    });
    const savedToken =
      await this.emailVerificationTokenRepository.save(emailToken);

    await this.mailService.sendEmailVerification(
      { firstName: savedUser.firstName, email: savedUser.email },
      verificationToken,
      savedToken.expiresAt,
    );

    return savedUser;
  }

  async signIn(
    signInDto: SignInDto,
    loginInfo?: { ip?: string; userAgent?: string },
  ) {
    const user = await this.userRepository.findOne({
      where: { email: signInDto.email },
      select: [
        'password',
        'email',
        'id',
        'firstName',
        'lastName',
        'emailVerified',
      ],
    });

    if (!user) {
      throw new UnauthorizedException('User does not exist');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email address before signing in',
      );
    }

    const isPasswordValid = await this.hashingService.compare(
      signInDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = await this.generateAccessToken(user.id);

    const location = loginInfo?.ip
      ? await this.geolocationService.getLocationFromIp(loginInfo.ip)
      : null;

    const deviceInfo = signInDto.deviceInfo?.userAgent
      ? this.deviceParserService.parseUserAgent(signInDto.deviceInfo.userAgent)
      : this.deviceParserService.parseUserAgent(loginInfo?.userAgent);

    const loginHistory = this.userLoginHistoryRepository.create({
      user,
      status: LoginStatus.SUCCESS,
      ipAddress: loginInfo?.ip,
      userAgent: loginInfo?.userAgent || signInDto.deviceInfo?.userAgent,
      browser: deviceInfo.browser,
      os: deviceInfo.os,
      deviceType: this.deviceParserService.formatDeviceInfo(deviceInfo),
      country: location?.country,
      city: location?.city,
      timezone: signInDto.deviceInfo?.timezone,
      language: signInDto.deviceInfo?.language,
    });

    await this.userLoginHistoryRepository.save(loginHistory);

    await this.mailService.sendLoginNotification(
      {
        firstName: user.firstName,
        email: user.email,
      },
      {
        timestamp: new Date().toLocaleString('en-US', {
          dateStyle: 'long',
          timeStyle: 'short',
        }),
        location: location
          ? this.geolocationService.formatLocation(location)
          : undefined,
        device: this.deviceParserService.formatDeviceInfo(deviceInfo),
        browser: deviceInfo.browser,
        os: deviceInfo.os,
        timezone: signInDto.deviceInfo?.timezone,
        language: signInDto.deviceInfo?.language,
        ip: loginInfo?.ip,
      },
    );

    return { token };
  }

  private async generateAccessToken(userId: string): Promise<string> {
    return this.jwtService.signAsync(
      { id: userId },
      {
        secret: this.jwtConfiguration.secret,
        expiresIn: this.jwtConfiguration.expiresIn,
      },
    );
  }
  async getUserFromTokenPayload(payload: { id: string }) {
    const user = await this.userRepository.findOne({
      where: { id: payload.id },
      relations: ['profilePicture', 'profilePicture.user'],
    });

    if (!user) throw new UnauthorizedException('User not found');

    return user;
  }

  async verifyEmail(
    verifyEmailDto: VerifyEmailDto,
  ): Promise<{ message: string }> {
    const { token } = verifyEmailDto;
    const hashedToken = this.cryptoService.hashToken(token);

    const emailToken = await this.emailVerificationTokenRepository.findOne({
      where: {
        token: hashedToken,
      },
      relations: ['user'],
    });

    if (!emailToken) {
      throw new BadRequestException('Invalid verification token');
    }

    if (emailToken.user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    if (emailToken.isUsed) {
      throw new BadRequestException('Verification token has already been used');
    }

    if (emailToken.isExpired) {
      throw new BadRequestException('Verification token has expired');
    }

    emailToken.isUsed = true;
    emailToken.usedAt = new Date();
    await this.emailVerificationTokenRepository.save(emailToken);

    await this.userRepository.update(emailToken.user.id, {
      emailVerified: true,
    });

    await this.mailService.sendSignUpWelcome({
      firstName: emailToken.user.firstName,
      email: emailToken.user.email,
    });

    return { message: 'Email verified successfully' };
  }

  async requestPasswordReset(
    requestPasswordResetDto: RequestPasswordResetDto,
    userAgent?: string,
  ): Promise<{ message: string }> {
    const { email } = requestPasswordResetDto;

    const user = await this.userRepository.findOne({
      where: { email },
      select: ['id', 'email', 'firstName', 'lastName'],
    });

    if (!user) {
      return {
        message:
          'If an account with that email exists, a password reset link has been sent',
      };
    }

    const resetToken = this.cryptoService.generatePasswordResetToken();

    const passwordToken = this.passwordResetTokenRepository.create({
      user,
      token: this.cryptoService.hashToken(resetToken),
      expiresAt: this.cryptoService.generateTokenExpiry(1), // 1 hour
      userAgent,
    });
    const savedToken =
      await this.passwordResetTokenRepository.save(passwordToken);

    await this.mailService.sendPasswordReset(
      {
        firstName: user.firstName,
        email: user.email,
      },
      resetToken,
      savedToken.expiresAt,
    );

    return {
      message:
        'If an account with that email exists, a password reset link has been sent',
    };
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
    ipAddress?: string,
  ): Promise<{ message: string }> {
    const { token, password } = resetPasswordDto;
    const hashedToken = this.cryptoService.hashToken(token);

    const passwordToken = await this.passwordResetTokenRepository.findOne({
      where: {
        token: hashedToken,
      },
      relations: ['user'],
    });

    if (!passwordToken) {
      throw new BadRequestException('Invalid reset token');
    }

    if (passwordToken.isUsed) {
      throw new BadRequestException('Reset token has already been used');
    }

    if (passwordToken.isExpired) {
      throw new BadRequestException('Reset token has expired');
    }

    const hashedPassword = await this.hashingService.hash(password);

    passwordToken.isUsed = true;
    passwordToken.usedAt = new Date();
    passwordToken.ipAddress = ipAddress;
    await this.passwordResetTokenRepository.save(passwordToken);

    await this.userRepository.update(passwordToken.user.id, {
      password: hashedPassword,
    });

    return { message: 'Password reset successfully' };
  }
}
