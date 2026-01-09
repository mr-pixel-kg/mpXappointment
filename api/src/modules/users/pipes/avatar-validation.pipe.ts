import {
  BadRequestException,
  Injectable,
  PayloadTooLargeException,
  PipeTransform,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_SIZE,
  type AvatarMimeType,
} from '../constants/avatar.constants';

@Injectable()
export class AvatarValidationPipe implements PipeTransform {
  transform(file: Express.Multer.File): Express.Multer.File {
    if (!file) {
      throw new BadRequestException('Avatar file is required');
    }

    if (file.size > AVATAR_MAX_SIZE) {
      throw new PayloadTooLargeException(
        `File size exceeds maximum allowed size of ${AVATAR_MAX_SIZE / (1024 * 1024)}MB`,
      );
    }

    if (!AVATAR_ALLOWED_MIME_TYPES.includes(file.mimetype as AvatarMimeType)) {
      throw new UnsupportedMediaTypeException(
        `Invalid file type. Allowed types: ${AVATAR_ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    return file;
  }
}
