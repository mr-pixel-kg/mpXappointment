import { createReadStream } from 'fs';
import { extname } from 'path';
import {
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Res,
  StreamableFile,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { Public } from '../../auth/decorators/public.decorator';
import { PluginIdEnum } from '../constants/plugin.constants';
import { PluginRegistryService } from '../infrastructure/services/plugin-registry.service';

@ApiTags('Plugin Assets')
@Controller('plugins')
export class PluginAssetsController {
  constructor(private readonly pluginRegistry: PluginRegistryService) {}

  @Get(':pluginId/icon')
  @Public()
  @Header('Cache-Control', 'public, max-age=86400')
  @ApiOperation({ summary: 'Get plugin icon' })
  @ApiParam({ name: 'pluginId', description: 'Plugin ID' })
  @ApiResponse({ status: 200, description: 'Plugin icon file' })
  @ApiResponse({ status: 404, description: 'Plugin has no icon' })
  getIcon(
    @Param('pluginId') pluginId: PluginIdEnum,
    @Res({ passthrough: true }) res: Response,
  ): StreamableFile {
    const iconPath = this.pluginRegistry.getIconPath(pluginId);
    if (!iconPath) {
      throw new NotFoundException('Plugin icon not found');
    }

    const ext = extname(iconPath).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : 'image/svg+xml';
    res.set('Content-Type', contentType);

    const stream = createReadStream(iconPath);
    return new StreamableFile(stream);
  }
}
