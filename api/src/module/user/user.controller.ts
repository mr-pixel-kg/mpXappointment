import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
} from '@nestjs/common';
import { UserService } from './user.service';
import { User } from './entity/user.entity';
import { Auth, GetUser } from '@/module/auth/decorator/auth.decorator';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { UpdateUserDto } from '@/module/user/dto/update-user.dto';
import { Paginate, Paginated, PaginateQuery } from 'nestjs-paginate';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get(':id')
  @Auth('Admin')
  async getUserById(@Param('id') id: string): Promise<User> {
    return this.userService.findUserById(id);
  }


  @Put('me')
  @Auth('User')
  @ApiOperation({ summary: 'Update authenticated user' })
  @ApiBody({ description: 'The user data to update', type: UpdateUserDto })
  async updateMe(
      @GetUser() user: User,
      @Body() updates: Partial<User>,
  ): Promise<User> {
    return this.userService.updateUser(user, updates);
  }


  @Put(':id')
  @Auth('Admin')
  @ApiOperation({ summary: 'Update user details' })
  @ApiParam({ name: 'id', description: 'The ID of the user to update' })
  @ApiBody({ description: 'The user data to update', type: UpdateUserDto })
  async updateUser(
    @Param('id') id: string,
    @Body() updates: Partial<User>,
  ): Promise<User> {
    const user = await this.userService.findUserById(id);
    return this.userService.updateUser(user, updates);
  }

  @Delete(':id')
  @Auth('Admin')
  async deleteUser(@Param('id') id: string): Promise<void> {
    const user = await this.userService.findUserById(id);
    return this.userService.deleteUser(user);
  }

  @Get()
  @Auth('Admin')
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
    return this.userService.findAll(query);
  }
}
