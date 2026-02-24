import type { ConfigService } from '@nestjs/config';

import type { StorageConfig } from '../../config/storage.config';

export class MediaUrlHolder {
  private static cdnUrl: string | undefined;
  private static baseUrl: string | undefined;

  static initialize(configService: ConfigService): void {
    const storageConfig = configService.get<StorageConfig>('storage');
    this.cdnUrl = storageConfig?.API_CDN_URL;
    this.baseUrl = storageConfig?.API_STORAGE_LOCAL_BASE_URL;
  }

  static getUrl(bucket: string, key: string): string {
    const base = this.cdnUrl || this.baseUrl || '/storage';
    return `${base}/${bucket}/${key}`;
  }

  static getUrlFromMedia(media: { bucket: string; key: string }): string {
    return this.getUrl(media.bucket, media.key);
  }
}
