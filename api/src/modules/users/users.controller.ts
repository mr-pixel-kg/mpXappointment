import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AVATAR_VALIDATION } from '../../storage/constants/storage.constants';
import { AvatarValidationPipe } from '../../storage/file-validation.pipe';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DeleteUserDto } from './dto/delete-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('access_token')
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

  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: AVATAR_VALIDATION.maxSize },
    }),
  )
  @ApiOperation({ summary: 'Upload Avatar' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: `Avatar image (max ${AVATAR_VALIDATION.maxSize / (1024 * 1024)}MB, allowed: ${AVATAR_VALIDATION.allowedMimeTypes.join(', ')})`,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    type: UserResponseDto,
    description: 'Avatar uploaded successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  @ApiResponse({ status: 413, description: 'File too large' })
  @ApiResponse({ status: 415, description: 'Unsupported media type' })
  async uploadAvatar(
    @ActiveUser() activeUser: ActiveUserData,
    @UploadedFile(AvatarValidationPipe) file: Express.Multer.File,
  ): Promise<UserResponseDto> {
    return this.usersService.uploadAvatar(activeUser.userId, file);
  }

  @Delete('me/avatar')
  @ApiOperation({ summary: 'Delete Avatar' })
  @ApiResponse({
    status: 200,
    type: UserResponseDto,
    description: 'Avatar deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'No avatar to delete' })
  async deleteAvatar(@ActiveUser() activeUser: ActiveUserData): Promise<UserResponseDto> {
    return this.usersService.deleteAvatar(activeUser.userId);
  }
}
