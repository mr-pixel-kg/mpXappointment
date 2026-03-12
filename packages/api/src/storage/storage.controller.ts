import { Controller, Get, Header, Param, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { Public } from '../modules/auth/decorators/public.decorator';
import { RequirePermissions } from '../modules/rbac/decorators/require-permissions.decorator';
import { StorageByOrgQueryDto } from './dto/storage-by-org-query.dto';
import { StorageStatsQueryDto } from './dto/storage-stats-query.dto';
import { StorageStatsResponseDto } from './dto/storage-stats-response.dto';
import { StorageService } from './storage.service';

@ApiTags('Storage')
@ApiBearerAuth('access_token')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Get('stats')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Get storage statistics' })
  @ApiResponse({ status: 200, type: StorageStatsResponseDto })
  async getStats(@Query() query: StorageStatsQueryDto): Promise<StorageStatsResponseDto> {
    return this.storageService.getStorageStats(query.organizationId);
  }

  @Get('stats/organizations')
  @RequirePermissions(['global:admin.provision'])
  @ApiOperation({ summary: 'Get storage usage by organization' })
  @ApiResponse({ status: 200 })
  async getByOrganization(@Query() query: StorageByOrgQueryDto) {
    return this.storageService.getStorageByOrganization(query);
  }

  @Get(':bucket/*path')
  @Public()
  @Header('Cache-Control', 'public, max-age=31536000')
  @ApiOperation({ summary: 'Serve File' })
  @ApiResponse({ status: 200, description: 'File content' })
  async serveFile(
    @Param('bucket') bucket: string,
    @Param('path') key: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const metadata = await this.storageService.getMetadata(bucket, key);
    const stream = await this.storageService.download(bucket, key);

    res.set({
      'Content-Type': metadata.contentType,
      'Content-Length': metadata.size,
      ETag: metadata.etag,
    });

    return new StreamableFile(stream);
  }
}
