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
}
