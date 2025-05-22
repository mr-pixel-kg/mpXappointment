import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import { Role, User } from '@/module/users/entities/user.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({
    summary: 'User login',
    description:
      'Authenticates a user and returns a JWT token along with user information.',
  })
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    const loginResult = await this.authService.login(
      loginDto.email,
      loginDto.password,
    );

    return {
      message: 'Login Successfully',
      user: {
        id: loginResult.id,
        firstName: loginResult.firstName,
        lastName: loginResult.lastName,
        email: loginResult.email,
      },
      token: loginResult.token,
    };
  }

  @Post('register')
  @ApiOperation({
    summary: 'User registration',
    description:
      "Registers a new user and returns the created user's basic information.",
  })
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto) {
    const user = await this.authService.register(
      registerDto.email,
      registerDto.firstName,
      registerDto.lastName,
      registerDto.password,
    );

    return {
      message: 'User registered successfully',
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    };
  }

  @Get('me')
  @Auth([Role.User])
  @ApiOperation({
    summary: 'Get current user profile',
    description:
      "Returns the authenticated user's profile information based on the provided JWT token.",
  })
  @HttpCode(HttpStatus.OK)
  me(@GetUser() user: User) {
    if (!user) {
      throw new UnauthorizedException('User not authorized');
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      pfp: user.pfp,

      role: user.role,
    };
  }
}
