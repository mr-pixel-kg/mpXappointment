import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Repository } from 'typeorm';
import { HashingService } from './hashing/hashing.service';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { RequestPasswordResetDto } from './dto/request-password-reset.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtService } from '@nestjs/jwt';
import { ConfigType, ConfigService } from '@nestjs/config';
import jwtConfig from '@/config/jwt.config';
import { MailService } from '@/mail/mail.service';
import { CryptoService } from './crypto/crypto.service';
import { GeolocationService } from './geolocation/geolocation.service';
import { DeviceParserService } from './utils/device-parser.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly hashingService: HashingService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    private readonly cryptoService: CryptoService,
    private readonly geolocationService: GeolocationService,
    private readonly deviceParserService: DeviceParserService,
    private readonly configService: ConfigService,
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

    const verificationToken = this.cryptoService.generateVerificationToken();
    const verificationTokenExpires = this.cryptoService.generateTokenExpiry(24); // 24 hours

    const user = {
      ...signUpDto,
      emailVerified: false,
      emailVerificationToken: this.cryptoService.hashToken(verificationToken),
      emailVerificationTokenExpires: verificationTokenExpires,
    };
    user.password = await this.hashingService.hash(user.password);
    const savedUser = await this.userRepository.save(user);

    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const verificationUrl = `${webUrl}/verify-email?token=${verificationToken}`;

    await this.mailService.sendTemplatedEmail({
      to: {
        name: `${savedUser.firstName} ${savedUser.lastName}`,
        email: savedUser.email,
      },
      template: 'auth/email-verification',
      context: {
        user: {
          id: savedUser.id.toString(),
          firstName: savedUser.firstName,
          lastName: savedUser.lastName,
          email: savedUser.email,
          fullName: `${savedUser.firstName} ${savedUser.lastName}`,
        },
        verificationUrl,
        expiresAt: verificationTokenExpires,
      },
    });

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

    await this.userRepository.update(user.id, {
      lastLoginAt: new Date(),
      lastLoginIp: loginInfo?.ip,
    });

    const token = await this.generateAccessToken(user.id);

    const location = loginInfo?.ip
      ? await this.geolocationService.getLocationFromIp(loginInfo.ip)
      : null;

    const deviceInfo = signInDto.deviceInfo?.userAgent
      ? this.deviceParserService.parseUserAgent(signInDto.deviceInfo.userAgent)
      : this.deviceParserService.parseUserAgent(loginInfo?.userAgent);

    await this.mailService.sendTemplatedEmail({
      to: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
      },
      template: 'auth/login-notification',
      context: {
        user: {
          id: user.id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          fullName: `${user.firstName} ${user.lastName}`,
        },
        loginInfo: {
          ip: loginInfo?.ip,
          userAgent: signInDto.deviceInfo?.userAgent || loginInfo?.userAgent,
          timestamp: new Date(),
          location: location
            ? this.geolocationService.formatLocation(location)
            : undefined,
          device: this.deviceParserService.formatDeviceInfo(deviceInfo),
          browser: deviceInfo.browser,
          os: deviceInfo.os,
          platform: signInDto.deviceInfo?.platform,
          language: signInDto.deviceInfo?.language,
          timezone: signInDto.deviceInfo?.timezone,
          screenResolution: signInDto.deviceInfo?.screenResolution,
          fingerprint: signInDto.deviceInfo?.fingerprint,
        },
      },
    });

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

    const user = await this.userRepository.findOne({
      where: {
        emailVerificationToken: hashedToken,
      },
      select: [
        'id',
        'email',
        'firstName',
        'lastName',
        'emailVerified',
        'emailVerificationToken',
        'emailVerificationTokenExpires',
      ],
    });

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    if (
      !user.emailVerificationTokenExpires ||
      this.cryptoService.isTokenExpired(user.emailVerificationTokenExpires)
    ) {
      throw new BadRequestException('Verification token has expired');
    }

    await this.userRepository.update(user.id, {
      emailVerified: true,
      emailVerificationToken: undefined,
      emailVerificationTokenExpires: undefined,
    });

    await this.mailService.sendTemplatedEmail({
      to: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
      },
      template: 'auth/sign-up',
      context: {
        user: {
          id: user.id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          fullName: `${user.firstName} ${user.lastName}`,
        },
      },
    });

    return { message: 'Email verified successfully' };
  }

  async requestPasswordReset(
    requestPasswordResetDto: RequestPasswordResetDto,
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
    const resetTokenExpires = this.cryptoService.generateTokenExpiry(1); // 1 hour

    await this.userRepository.update(user.id, {
      passwordResetToken: this.cryptoService.hashToken(resetToken),
      passwordResetTokenExpires: resetTokenExpires,
    });

    const webUrl = this.configService.getOrThrow<string>('api.web_url');
    const resetUrl = `${webUrl}/reset-password?token=${resetToken}`;

    await this.mailService.sendTemplatedEmail({
      to: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
      },
      template: 'auth/password-reset',
      context: {
        user: {
          id: user.id.toString(),
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          fullName: `${user.firstName} ${user.lastName}`,
        },
        resetUrl,
        expiresAt: resetTokenExpires,
      },
    });

    return {
      message:
        'If an account with that email exists, a password reset link has been sent',
    };
  }

  async resetPassword(
    resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    const { token, password } = resetPasswordDto;
    const hashedToken = this.cryptoService.hashToken(token);

    const user = await this.userRepository.findOne({
      where: {
        passwordResetToken: hashedToken,
      },
      select: [
        'id',
        'email',
        'firstName',
        'lastName',
        'passwordResetToken',
        'passwordResetTokenExpires',
      ],
    });

    if (!user) {
      throw new BadRequestException('Invalid reset token');
    }

    if (
      !user.passwordResetTokenExpires ||
      this.cryptoService.isTokenExpired(user.passwordResetTokenExpires)
    ) {
      throw new BadRequestException('Reset token has expired');
    }

    const hashedPassword = await this.hashingService.hash(password);

    await this.userRepository.update(user.id, {
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetTokenExpires: undefined,
    });

    return { message: 'Password reset successfully' };
  }
}
