import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Res,
  UseInterceptors,
  UploadedFile,
  Put,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { UserRole } from './enums/user-role.enum';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';
import { User } from '@/modules/users/entities/user.entity';
import { ActiveUser } from '@/modules/auth/decorators/active-user.decorator';
import { ApiPaginationQuery } from '@/common/decorators/api-pagination-query.decorator';
import { ApiBody, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Auth(AuthType.Bearer)
  @Roles(UserRole.ADMIN)
  @Get()
  @ApiPaginationQuery()
  findAll(@Paginate() query: PaginateQuery): Promise<Paginated<User>> {
    return this.usersService.findAll(query);
  }

  @Auth(AuthType.None)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  @Auth(AuthType.Bearer)
  @Roles(UserRole.USER)
  @Patch()
  async update(
    @Body() updateUserDto: UpdateUserDto,
    @ActiveUser() currentUser: User,
  ) {
    return this.usersService.update(currentUser.id, updateUserDto);
  }

  @Auth(AuthType.Bearer)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Get(':userId/pfp/:pfpId')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get organization profile picture' })
  async getOrganizationPfp(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('pfpId', ParseUUIDPipe) pfpId: string,
    @Res() res: Response,
  ) {
    const pfp = await this.usersService.getUserPfp(userId, pfpId);

    const stream = await this.usersService.getProfilePictureStream(
      pfp.filePath,
    );

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    stream.on('error', (err) => {
      console.error('Stream error:', err);
      res.status(500).send('Error streaming file.');
    });

    stream.pipe(res);
  }

  @Auth(AuthType.Bearer)
  @Put('pfp')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Update organization profile picture' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'Profile picture file',
        },
      },
    },
  })
  async uploadPfp(
    @UploadedFile() file: Express.Multer.File,
    @ActiveUser() user: User,
  ) {
    return this.usersService.updateUserPfp(user.id, file);
  }
}
