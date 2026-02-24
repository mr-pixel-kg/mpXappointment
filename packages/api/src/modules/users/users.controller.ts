import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AVATAR_VALIDATION } from '../../storage/constants/storage.constants';
import { AvatarValidationPipe } from '../../storage/file-validation.pipe';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { AdminUserQueryDto } from './dto/admin-user-query.dto';
import {
  AdminUserDetailResponseDto,
  PaginatedAdminUserResponseDto,
} from './dto/admin-user-response.dto';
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

  @Get()
  @RequirePermissions(['global:users.read'])
  @ApiOperation({ summary: 'List All Users' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of all users',
    type: PaginatedAdminUserResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(@Query() query: AdminUserQueryDto): Promise<PaginatedAdminUserResponseDto> {
    return this.usersService.findAllPaginated(query);
  }

  @Get(':userId')
  @RequirePermissions(['global:users.read'])
  @ApiOperation({ summary: 'Get User Details' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'User details with memberships and sessions',
    type: AdminUserDetailResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findOne(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<AdminUserDetailResponseDto> {
    return this.usersService.findByIdWithDetails(userId);
  }

  @Patch(':userId')
  @RequirePermissions(['global:users.manage'])
  @ApiOperation({ summary: 'Update User' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    type: UserResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Cannot change your own role' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @ActiveUser() activeUser: ActiveUserData,
    @Body() dto: AdminUpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.usersService.adminUpdateUser(userId, dto, activeUser.userId);
  }

  @Delete(':userId')
  @RequirePermissions(['global:users.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete User' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiResponse({ status: 400, description: 'Cannot delete your own account' })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(
    @Param('userId', ParseUUIDPipe) userId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<void> {
    await this.usersService.adminDeleteUser(userId, activeUser.userId);
  }

  @Post(':userId/avatar')
  @RequirePermissions(['global:users.manage'])
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: AVATAR_VALIDATION.maxSize },
    }),
  )
  @ApiOperation({ summary: 'Upload User Avatar (Admin)' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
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
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async adminUploadAvatar(
    @Param('userId', ParseUUIDPipe) userId: string,
    @UploadedFile(AvatarValidationPipe) file: Express.Multer.File,
  ): Promise<UserResponseDto> {
    return this.usersService.uploadAvatar(userId, file);
  }

  @Delete(':userId/avatar')
  @RequirePermissions(['global:users.manage'])
  @ApiOperation({ summary: 'Delete User Avatar (Admin)' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    type: UserResponseDto,
    description: 'Avatar deleted successfully',
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found or no avatar' })
  async adminDeleteAvatar(
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<UserResponseDto> {
    return this.usersService.deleteAvatar(userId);
  }

  @Post(':userId/send-password-reset')
  @RequirePermissions(['global:users.manage'])
  @ApiOperation({ summary: 'Send Password Reset Email' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Password reset initiated',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Password reset email sent' },
      },
    },
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async sendPasswordReset(
    @Param('userId', ParseUUIDPipe) userId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<{ success: boolean; message: string }> {
    await this.usersService.adminSendPasswordReset(userId, activeUser.userId);
    return { success: true, message: 'Password reset initiated' };
  }

  @Post(':userId/invalidate-sessions')
  @RequirePermissions(['global:users.manage'])
  @ApiOperation({ summary: 'Invalidate User Sessions' })
  @ApiParam({ name: 'userId', description: 'User ID', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Sessions invalidated',
    schema: {
      type: 'object',
      properties: {
        invalidatedCount: { type: 'number', example: 3 },
      },
    },
  })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async invalidateSessions(
    @Param('userId', ParseUUIDPipe) userId: string,
    @ActiveUser() activeUser: ActiveUserData,
  ): Promise<{ invalidatedCount: number }> {
    return this.usersService.adminInvalidateSessions(userId, activeUser.userId);
  }
}
