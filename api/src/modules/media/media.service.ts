import { Injectable, NotFoundException } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { Readable } from 'stream';
import { FileStorageService } from '@/file-storage/file-storage.service';
import { MediaRepository } from './repositories/media.repository';
import { Media } from './entities/media.entity';

@Injectable()
export class MediaService {
  constructor(
    @InjectPinoLogger(MediaService.name)
    private readonly logger: PinoLogger,
    private readonly mediaRepository: MediaRepository,
    private readonly fileStorageService: FileStorageService,
  ) {}

  async upload(
    file: Express.Multer.File,
    filePath: string,
    uploadedById?: string,
  ): Promise<Media> {
    const fileBuffer = file.buffer;
    const mimeType = file.mimetype;
    const fileName = file.originalname;

    await this.fileStorageService.uploadFile(filePath, fileBuffer, mimeType);

    const media = await this.mediaRepository.create({
      filePath,
      fileName,
      mimeType,
      fileSize: fileBuffer.length,
      uploadedBy: uploadedById ? { id: uploadedById } : undefined,
    });

    this.logger.info(`Media uploaded: ${media.id} (${filePath})`);

    return media;
  }

  async findById(id: string): Promise<Media> {
    const media = await this.mediaRepository.findById(id);
    if (!media) {
      throw new NotFoundException(`Media with ID ${id} not found`);
    }
    return media;
  }

  async getFileStream(id: string): Promise<{
    stream: Readable;
    mimeType: string;
    fileName: string;
  }> {
    const media = await this.findById(id);
    const stream = await this.fileStorageService.getFile(media.filePath);

    return {
      stream,
      mimeType: media.mimeType,
      fileName: media.fileName,
    };
  }

  async delete(id: string): Promise<void> {
    const media = await this.findById(id);

    try {
      await this.fileStorageService.deleteFile(media.filePath);
      this.logger.info(`Deleted file from storage: ${media.filePath}`);
    } catch (error) {
      this.logger.warn(
        `Failed to delete file from storage: ${media.filePath} - ${error.message}`,
      );
    }

    await this.mediaRepository.remove(media);
    this.logger.info(`Media deleted: ${id}`);
  }

  async deleteByPathPrefix(pathPrefix: string): Promise<number> {
    try {
      await this.fileStorageService.deleteDirectory(pathPrefix);
      this.logger.info(`Deleted directory from storage: ${pathPrefix}`);
    } catch (error) {
      this.logger.warn(
        `Failed to delete directory from storage: ${pathPrefix} - ${error.message}`,
      );
    }

    const deletedCount =
      await this.mediaRepository.deleteByPathPrefix(pathPrefix);
    this.logger.info(
      `Deleted ${deletedCount} media records with path prefix: ${pathPrefix}`,
    );

    return deletedCount;
  }
}
