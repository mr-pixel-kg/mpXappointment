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
import bcrypt from 'bcrypt';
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
  ): Promise<{
    token: string;
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  }> {
    const user = await this.userService.findUserByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      token: this.generateToken(user),
      email: user.email,
      userId: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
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
        newUser.password = await bcrypt.hash(password, 10);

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
    const payload = { userId: user.id, type: 'auth' };
    return this.jwtService.sign(payload);
  }
}
