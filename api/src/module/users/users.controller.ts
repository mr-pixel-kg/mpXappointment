import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Put,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Response } from 'express';
import { UsersService } from './users.service';
import { Role, User } from '@/module/users/entities/user.entity';
import { Auth, GetUser } from '@/module/auth/decorators/auth.decorator';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { UpdateUserDto } from '@/module/users/dto/update-user.dto';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { FileInterceptor } from '@nestjs/platform-express';
import sharp from 'sharp';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  @Auth([Role.Admin])
  async getUserById(@Param('id') id: string): Promise<User | null> {
    const user = await this.usersService.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User not found`);
    }
    return user;
  }

  @Patch('me')
  @Auth([Role.User])
  @ApiOperation({ summary: 'Update authenticated user' })
  @ApiBody({ description: 'The user data to update', type: UpdateUserDto })
  async updateMe(
    @GetUser() user: User,
    @Body() updates: UpdateUserDto,
  ): Promise<User> {
    return this.usersService.updateUser(user, updates);
  }

  @Put('pfp')
  @ApiOperation({
    summary: 'Update user profile picture',
    description: 'Allows the user to update their profile picture.',
  })
  @Auth([Role.User])
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async updateUserProfilePicture(
    @GetUser() user: User,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<User | null> {
    if (!user || !file?.buffer) {
      throw new BadRequestException('User or file missing');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize({
        width: 500,
        height: 500,
        fit: sharp.fit.cover,
        position: sharp.strategy.entropy,
      })
      .jpeg()
      .toBuffer();
    return this.usersService.updateProfilePicture(user.id, processedBuffer);
  }

  @Get('/pfp/:id')
  @ApiOperation({
    summary: 'Get user profile picture',
    description: 'Fetches the profile picture of a user by ID.',
  })
  async getUserProfilePicture(@Param('id') id: string, @Res() res: Response) {
    const pfp = await this.usersService.getPfpById(id);

    if (!pfp) {
      return res.status(404).json({ message: 'Profile picture not found' });
    }

    res.set({
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Disposition': `inline; filename="${id}.jpeg"`,
      'Accept-Ranges': 'bytes',
    });

    return res.send(pfp);
  }

  @Patch(':id')
  @Auth([Role.Admin])
  @ApiOperation({ summary: 'Update user details' })
  @ApiParam({ name: 'id', description: 'The ID of the user to update' })
  @ApiBody({ description: 'The user data to update', type: UpdateUserDto })
  async updateUser(
    @Param('id') id: string,
    @Body() updates: Partial<User>,
  ): Promise<User> {
    const user = await this.usersService.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User not found`);
    }
    return this.usersService.updateUser(user, updates);
  }

  @Delete(':id')
  @Auth([Role.Admin])
  async deleteUser(@Param('id') id: string): Promise<void> {
    const user = await this.usersService.findUserById(id);
    if (!user) {
      throw new NotFoundException(`User not found`);
    }
    return this.usersService.deleteUser(user);
  }

  @Get()
  @Auth([Role.Admin])
  @ApiOperation({
    summary: 'Get all users with advanced search, sorting, and pagination',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by first name, last name, or email',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    example: 'createdAt:DESC',
    description:
      'Sort results by field in the format "Field:Direction" (e.g., "createdAt:DESC", "firstName:ASC").',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'The number of results per page.',
    type: Number,
    example: 10,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'The page number for pagination',
    type: Number,
    example: 1,
  })
  public findAll(@Paginate() query: PaginateQuery): Promise<Paginated<User>> {
    return this.usersService.findAll(query);
  }

  @Get('2fa/setup/secret')
  @Auth([Role.User])
  @ApiOperation({ summary: 'Generate 2FA secret (text only)' })
  async get2FASecret(@GetUser() user: User) {
    return await this.usersService.generateTwoFactorSecret(user);
  }

  @Get('2fa/setup/qrcode')
  @Auth([Role.User])
  @ApiOperation({ summary: 'Generate 2FA QR Code image (as PNG)' })
  async get2FAQRCode(@GetUser() user: User, @Res() res: Response) {
    const imgBuffer = await this.usersService.getTwoFactorQRCode(user);

    res.set({
      'Content-Type': 'image/png',
      'Content-Disposition': 'inline; filename="2fa-setup.png"',
    });
    res.send(imgBuffer);
  }

  @Post('2fa/enable')
  @Auth([Role.User])
  @ApiOperation({ summary: 'Enable 2FA after verifying the code' })
  @ApiBody({
    schema: { type: 'object', properties: { token: { type: 'string' } } },
  })
  async enable2FA(@GetUser() user: User, @Body('token') token: string) {
    return this.usersService.enableTwoFactor(user, token);
  }

  @Delete('2fa/disable')
  @Auth([Role.User])
  @ApiOperation({ summary: 'Disable 2FA for the user' })
  async disable2FA(@GetUser() user: User) {
    return this.usersService.disableTwoFactor(user);
  }
}
