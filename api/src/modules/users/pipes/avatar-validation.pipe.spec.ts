import {
  BadRequestException,
  PayloadTooLargeException,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

import { AVATAR_ALLOWED_MIME_TYPES, AVATAR_MAX_SIZE } from '../constants/avatar.constants';
import { AvatarValidationPipe } from './avatar-validation.pipe';

describe('AvatarValidationPipe', () => {
  let pipe: AvatarValidationPipe;

  const createMockFile = (overrides: Partial<Express.Multer.File> = {}): Express.Multer.File => ({
    fieldname: 'avatar',
    originalname: 'test-avatar.png',
    encoding: '7bit',
    mimetype: 'image/png',
    size: 1024,
    destination: '/tmp',
    filename: 'test.png',
    path: '/tmp/test.png',
    buffer: Buffer.from('test'),
    stream: {} as never,
    ...overrides,
  });

  beforeEach(() => {
    pipe = new AvatarValidationPipe();
  });

  describe('transform', () => {
    it('should return valid file unchanged', () => {
      const file = createMockFile();

      const result = pipe.transform(file);

      expect(result).toBe(file);
    });

    it('should accept PNG files', () => {
      const file = createMockFile({ mimetype: 'image/png' });

      const result = pipe.transform(file);

      expect(result).toBe(file);
    });

    it('should accept JPEG files', () => {
      const file = createMockFile({ mimetype: 'image/jpeg' });

      const result = pipe.transform(file);

      expect(result).toBe(file);
    });

    it('should accept WebP files', () => {
      const file = createMockFile({ mimetype: 'image/webp' });

      const result = pipe.transform(file);

      expect(result).toBe(file);
    });

    it('should accept file at exactly max size', () => {
      const file = createMockFile({ size: AVATAR_MAX_SIZE });

      const result = pipe.transform(file);

      expect(result).toBe(file);
    });
  });

  describe('file required validation', () => {
    it('should throw BadRequestException when file is null', () => {
      expect(() => pipe.transform(null as never)).toThrow(BadRequestException);
    });

    it('should throw BadRequestException when file is undefined', () => {
      expect(() => pipe.transform(undefined as never)).toThrow(BadRequestException);
    });

    it('should include descriptive message for missing file', () => {
      expect(() => pipe.transform(null as never)).toThrow('Avatar file is required');
    });
  });

  describe('file size validation', () => {
    it('should throw PayloadTooLargeException when file exceeds max size', () => {
      const file = createMockFile({ size: AVATAR_MAX_SIZE + 1 });

      expect(() => pipe.transform(file)).toThrow(PayloadTooLargeException);
    });

    it('should throw PayloadTooLargeException for significantly oversized file', () => {
      const file = createMockFile({ size: 10 * 1024 * 1024 });

      expect(() => pipe.transform(file)).toThrow(PayloadTooLargeException);
    });

    it('should include max size in error message', () => {
      const file = createMockFile({ size: AVATAR_MAX_SIZE + 1 });

      expect(() => pipe.transform(file)).toThrow(
        `File size exceeds maximum allowed size of ${AVATAR_MAX_SIZE / (1024 * 1024)}MB`,
      );
    });
  });

  describe('mime type validation', () => {
    it('should throw UnsupportedMediaTypeException for GIF files', () => {
      const file = createMockFile({ mimetype: 'image/gif' });

      expect(() => pipe.transform(file)).toThrow(UnsupportedMediaTypeException);
    });

    it('should throw UnsupportedMediaTypeException for BMP files', () => {
      const file = createMockFile({ mimetype: 'image/bmp' });

      expect(() => pipe.transform(file)).toThrow(UnsupportedMediaTypeException);
    });

    it('should throw UnsupportedMediaTypeException for SVG files', () => {
      const file = createMockFile({ mimetype: 'image/svg+xml' });

      expect(() => pipe.transform(file)).toThrow(UnsupportedMediaTypeException);
    });

    it('should throw UnsupportedMediaTypeException for PDF files', () => {
      const file = createMockFile({ mimetype: 'application/pdf' });

      expect(() => pipe.transform(file)).toThrow(UnsupportedMediaTypeException);
    });

    it('should throw UnsupportedMediaTypeException for text files', () => {
      const file = createMockFile({ mimetype: 'text/plain' });

      expect(() => pipe.transform(file)).toThrow(UnsupportedMediaTypeException);
    });

    it('should include allowed types in error message', () => {
      const file = createMockFile({ mimetype: 'image/gif' });

      expect(() => pipe.transform(file)).toThrow(
        `Invalid file type. Allowed types: ${AVATAR_ALLOWED_MIME_TYPES.join(', ')}`,
      );
    });
  });

  describe('validation order', () => {
    it('should check for file presence before size', () => {
      expect(() => pipe.transform(null as never)).toThrow(BadRequestException);
    });

    it('should check size before mime type', () => {
      const file = createMockFile({
        size: AVATAR_MAX_SIZE + 1,
        mimetype: 'image/gif',
      });

      expect(() => pipe.transform(file)).toThrow(PayloadTooLargeException);
    });
  });
});
