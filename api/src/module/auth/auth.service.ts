import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  InternalServerErrorException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '@/module/users/users.service';
import { User } from '@/module/users/entities/user.entity';
import { DataSource } from 'typeorm';

@Injectable()
export class AuthService {
  constructor(
    @Inject(forwardRef(() => UsersService))
    private userService: UsersService,
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Validate user credentials and return JWT token.
   */
  async login(
    email: string,
    password: string,
    otp?: string,
  ): Promise<
    | {
        user: Partial<User>;
        token: string;
      }
    | { requiresTwoFactor: true }
  > {
    let user = await this.userService.findUserByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid email or password');

    user = await this.userService.findUserPasswordById(user.id);
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid)
      throw new UnauthorizedException('Invalid email or password');

    if (user.isTwoFactorEnabled) {
      if (!user.twoFactorSecret) {
        throw new InternalServerErrorException('Two-factor secret is missing');
      }

      if (!otp) return { requiresTwoFactor: true };

      const speakeasy = await import('speakeasy');
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token: otp,
        window: 1,
      });

      if (!verified) throw new UnauthorizedException('Invalid two-factor code');
    }

    return {
      user: {
        email: user.email,
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      token: this.generateToken(user),
    };
  }

  /**
   * Register a new user, hash password.
   */
  async register(
    email: string,
    firstName: string,
    lastName: string,
    password: string,
  ): Promise<User> {
    const existingUser = await this.userService.findUserByEmail(email);
    if (existingUser) {
      throw new ConflictException('Email already in use');
    }

    return this.dataSource.transaction(async (transactionalEntityManager) => {
      try {
        const newUser = new User();
        newUser.email = email;
        newUser.firstName = firstName;
        newUser.lastName = lastName;
        newUser.password = await newUser.hashPassword(password);

        await transactionalEntityManager.save(User, newUser);

        return newUser;
      } catch (error) {
        throw new InternalServerErrorException(
          'Failed to register user: ' + error.message,
        );
      }
    });
  }

  /**
   * Generate a JWT token for authentication.
   */
  private generateToken(user: User): string {
    const payload = { id: user.id, type: 'auth' };
    return this.jwtService.sign(payload);
  }
}
