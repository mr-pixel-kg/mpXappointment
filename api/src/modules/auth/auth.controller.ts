import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { SignUpDto } from './dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto';
import { AuthService } from './auth.service';
import { Auth } from './decorators/auth.decorator';
import { AuthType } from './enums/auth-type.enum';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { User } from '@/modules/users/entities/user.entity';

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
  async signIn(@Body() signInDto: SignInDto) {
    return await this.authService.signIn(signInDto);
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
    };
  }
}
