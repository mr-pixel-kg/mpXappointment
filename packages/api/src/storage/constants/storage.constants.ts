export const STORAGE_PROVIDER_TOKEN = 'STORAGE_PROVIDER';

export const DEFAULT_STORAGE_BUCKET = 'mpxappointment';

export enum StorageResourceType {
  USERS = 'users',
  CALENDARS = 'calendars',
  ORGANIZATIONS = 'organizations',
  FORMS = 'forms',
  APPOINTMENTS = 'appointments',
}

export enum StorageAssetType {
  AVATAR = 'avatar',
  LOGO = 'logo',
  FAVICON = 'favicon',
}

export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const EXTENDED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const;

export type ImageMimeType = (typeof IMAGE_MIME_TYPES)[number];
export type ExtendedImageMimeType = (typeof EXTENDED_IMAGE_MIME_TYPES)[number];

export interface FileValidationPreset {
  maxSize: number;
  allowedMimeTypes: readonly string[];
  outputSize?: number;
  outputFormat?: 'webp' | 'png' | 'jpeg';
  quality?: number;
}

export const AVATAR_VALIDATION: FileValidationPreset = {
  maxSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: IMAGE_MIME_TYPES,
  outputSize: 512, // 512x512px
  outputFormat: 'webp',
  quality: 85,
};

export const LOGO_VALIDATION: FileValidationPreset = {
  maxSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: EXTENDED_IMAGE_MIME_TYPES,
  outputSize: 256, // 256x256px
  outputFormat: 'webp',
  quality: 85,
};

export const FAVICON_VALIDATION: FileValidationPreset = {
  maxSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: IMAGE_MIME_TYPES,
  outputSize: 32, // 32x32px
  outputFormat: 'png',
  quality: 100,
};

export class StoragePaths {
  static generateTimestampedFilename(extension: string): string {
    const timestamp = Date.now();
    const ext = extension.startsWith('.') ? extension.slice(1) : extension;
    return `${timestamp}.${ext}`;
  }

  private static buildPath(
    resourceType: StorageResourceType,
    resourceId: string,
    assetType: StorageAssetType,
    filename: string,
  ): string {
    return `${resourceType}/${resourceId}/${assetType}/${filename}`;
  }

  static userAvatar(userId: string, filename: string): string {
    return this.buildPath(StorageResourceType.USERS, userId, StorageAssetType.AVATAR, filename);
  }

  static calendarAvatar(calendarId: string, filename: string): string {
    return this.buildPath(
      StorageResourceType.CALENDARS,
      calendarId,
      StorageAssetType.AVATAR,
      filename,
    );
  }

  static organizationLogo(organizationId: string, filename: string): string {
    return this.buildPath(
      StorageResourceType.ORGANIZATIONS,
      organizationId,
      StorageAssetType.LOGO,
      filename,
    );
  }

  static formFavicon(formId: string, filename: string): string {
    return this.buildPath(StorageResourceType.FORMS, formId, StorageAssetType.FAVICON, filename);
  }
}
