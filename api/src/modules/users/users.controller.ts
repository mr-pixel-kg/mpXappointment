import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DeleteUserDto } from './dto/delete-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get Profile' })
  @ApiResponse({
    status: 200,
    description: 'Returns the authenticated user',
    type: UserResponseDto,
  })
  async getProfile(@ActiveUser() activeUser: ActiveUserData): Promise<UserResponseDto> {
    return this.usersService.findById(activeUser.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update Profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully', type: UserResponseDto })
  async updateProfile(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.updateProfile(activeUser.userId, dto);
  }

  @Patch('me/password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Change Password' })
  @ApiResponse({ status: 204, description: 'Password changed successfully' })
  async changePassword(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.usersService.changePassword(activeUser.userId, dto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete Account' })
  @ApiResponse({ status: 204, description: 'Account deleted successfully' })
  @ApiResponse({ status: 401, description: 'Password is incorrect' })
  async deleteAccount(
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: DeleteUserDto,
  ): Promise<void> {
    await this.usersService.deleteAccount(activeUser.userId, dto.password);
  }
}
