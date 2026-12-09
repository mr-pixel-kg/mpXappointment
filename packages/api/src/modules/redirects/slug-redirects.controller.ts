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
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { CreateSlugRedirectDto } from './dto/create-slug-redirect.dto';
import { SlugRedirectQueryDto } from './dto/slug-redirect-query.dto';
import {
  PaginatedSlugRedirectResponseDto,
  SlugRedirectResponseDto,
} from './dto/slug-redirect-response.dto';
import { UpdateSlugRedirectDto } from './dto/update-slug-redirect.dto';
import { SlugRedirectsService } from './slug-redirects.service';

@ApiTags('Redirects')
@ApiBearerAuth('access_token')
@Controller('redirects')
export class SlugRedirectsController {
  constructor(private readonly slugRedirectsService: SlugRedirectsService) {}

  @Get()
  @RequirePermissions(['global:redirects.read'])
  @ApiOperation({ summary: 'List booking link redirects' })
  @ApiResponse({ status: 200, type: PaginatedSlugRedirectResponseDto })
  @ApiResponse({ status: 403, description: 'Insufficient permissions' })
  async findAll(@Query() query: SlugRedirectQueryDto): Promise<PaginatedSlugRedirectResponseDto> {
    return this.slugRedirectsService.findAll(query);
  }

  @Post()
  @RequirePermissions(['global:redirects.manage'])
  @ApiOperation({ summary: 'Create a manual booking link alias' })
  @ApiResponse({ status: 201, type: SlugRedirectResponseDto })
  @ApiResponse({
    status: 404,
    description: 'Target organization, calendar or booking form not found',
  })
  @ApiResponse({ status: 409, description: 'Slug is already in use' })
  async create(
    @ActiveUser() user: ActiveUserData,
    @Body() dto: CreateSlugRedirectDto,
  ): Promise<SlugRedirectResponseDto> {
    return this.slugRedirectsService.create(user.userId, dto);
  }

  @Patch(':redirectId')
  @RequirePermissions(['global:redirects.manage'])
  @ApiOperation({ summary: 'Enable or disable a redirect' })
  @ApiParam({ name: 'redirectId', description: 'Redirect ID', format: 'uuid' })
  @ApiResponse({ status: 200, type: SlugRedirectResponseDto })
  @ApiResponse({ status: 404, description: 'Redirect not found' })
  async update(
    @Param('redirectId', ParseUUIDPipe) redirectId: string,
    @ActiveUser() user: ActiveUserData,
    @Body() dto: UpdateSlugRedirectDto,
  ): Promise<SlugRedirectResponseDto> {
    return this.slugRedirectsService.update(redirectId, user.userId, dto);
  }

  @Delete(':redirectId')
  @RequirePermissions(['global:redirects.manage'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a redirect' })
  @ApiParam({ name: 'redirectId', description: 'Redirect ID', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Redirect deleted' })
  @ApiResponse({ status: 404, description: 'Redirect not found' })
  async remove(
    @Param('redirectId', ParseUUIDPipe) redirectId: string,
    @ActiveUser() user: ActiveUserData,
  ): Promise<void> {
    await this.slugRedirectsService.remove(redirectId, user.userId);
  }
}
