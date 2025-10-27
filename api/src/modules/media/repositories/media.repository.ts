import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Media } from '../entities/media.entity';

export interface CreateMediaData {
  filePath: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedBy?: { id: string };
}

@Injectable()
export class MediaRepository {
  constructor(
    @InjectRepository(Media)
    private readonly repository: Repository<Media>,
  ) {}

  async findById(id: string): Promise<Media | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async create(data: CreateMediaData): Promise<Media> {
    const media = this.repository.create(data);
    return this.repository.save(media);
  }

  async remove(media: Media): Promise<void> {
    await this.repository.remove(media);
  }

  async findByPathPrefix(pathPrefix: string): Promise<Media[]> {
    return this.repository
      .createQueryBuilder('media')
      .where('media.file_path LIKE :pathPrefix', {
        pathPrefix: `${pathPrefix}%`,
      })
      .getMany();
  }

  async deleteByPathPrefix(pathPrefix: string): Promise<number> {
    const result = await this.repository
      .createQueryBuilder()
      .delete()
      .from(Media)
      .where('file_path LIKE :pathPrefix', { pathPrefix: `${pathPrefix}%` })
      .execute();

    return result.affected || 0;
  }
}
