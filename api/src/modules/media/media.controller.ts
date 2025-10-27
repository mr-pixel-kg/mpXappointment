import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Res,
  NotFoundException,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { MediaService } from './media.service';
import { Auth } from '@/modules/auth/decorators/auth.decorator';
import { AuthType } from '@/modules/auth/enums/auth-type.enum';

@ApiTags('Media')
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get(':id')
  @Auth(AuthType.None)
  @ApiOperation({ summary: 'Get media file by ID' })
  @ApiParam({
    name: 'id',
    description: 'Media UUID',
    type: 'string',
    format: 'uuid',
  })
  async getMedia(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    try {
      const { stream, mimeType } = await this.mediaService.getFileStream(id);

      res.setHeader('Content-Type', mimeType || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      stream.on('error', (err) => {
        console.error('Stream error:', err);
        res.status(500).send('Error streaming file.');
      });

      stream.pipe(res);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException('Media not found');
    }
  }
}
