import {
  BadRequestException,
  Injectable,
  PayloadTooLargeException,
  PipeTransform,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import {
  AVATAR_VALIDATION,
  FAVICON_VALIDATION,
  type FileValidationPreset,
  LOGO_VALIDATION,
} from './constants/storage.constants';

@Injectable()
export class FileValidationPipe implements PipeTransform {
  constructor(private readonly preset: FileValidationPreset) {}

  transform(file: Express.Multer.File): Express.Multer.File {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (file.size > this.preset.maxSize) {
      throw new PayloadTooLargeException(
        `File size exceeds maximum allowed size of ${this.preset.maxSize / (1024 * 1024)}MB`,
      );
    }

    if (!this.preset.allowedMimeTypes.includes(file.mimetype)) {
      throw new UnsupportedMediaTypeException(
        `Invalid file type. Allowed types: ${this.preset.allowedMimeTypes.join(', ')}`,
      );
    }

    return file;
  }
}

@Injectable()
export class AvatarValidationPipe extends FileValidationPipe {
  constructor() {
    super(AVATAR_VALIDATION);
  }
}

@Injectable()
export class LogoValidationPipe extends FileValidationPipe {
  constructor() {
    super(LOGO_VALIDATION);
  }
}

@Injectable()
export class FaviconValidationPipe extends FileValidationPipe {
  constructor() {
    super(FAVICON_VALIDATION);
  }
}
