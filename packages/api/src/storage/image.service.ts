import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';

import type { FileValidationPreset } from './constants/storage.constants';

export interface ProcessedImage {
  buffer: Buffer;
  mimeType: string;
  extension: string;
}

@Injectable()
export class ImageService {
  private readonly logger = new Logger(ImageService.name);

  async processSquareImage(buffer: Buffer, preset: FileValidationPreset): Promise<ProcessedImage> {
    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();

      const width = metadata.width || preset.outputSize || 512;
      const height = metadata.height || preset.outputSize || 512;
      const size = Math.min(width, height);

      const outputSize = preset.outputSize || 512;

      let pipeline = image
        .extract({
          left: Math.floor((width - size) / 2),
          top: Math.floor((height - size) / 2),
          width: size,
          height: size,
        })
        .resize(outputSize, outputSize);

      const format = preset.outputFormat || 'webp';
      const quality = preset.quality || 85;

      switch (format) {
        case 'webp':
          pipeline = pipeline.webp({ quality });
          break;
        case 'png':
          pipeline = pipeline.png({ quality });
          break;
        case 'jpeg':
          pipeline = pipeline.jpeg({ quality });
          break;
      }

      const processedBuffer = await pipeline.toBuffer();

      return {
        buffer: processedBuffer,
        mimeType: `image/${format}`,
        extension: format,
      };
    } catch (error) {
      this.logger.error(
        `Failed to process image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new BadRequestException('Invalid or corrupted image file');
    }
  }
}
