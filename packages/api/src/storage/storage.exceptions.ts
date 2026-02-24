import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

const NOT_FOUND_CODES = ['NotFound', 'NoSuchKey', 'NoSuchBucket'];
const ACCESS_DENIED_CODES = ['AccessDenied', 'InvalidAccessKeyId', 'SignatureDoesNotMatch'];
const BAD_REQUEST_CODES = ['BucketNotEmpty', 'InvalidBucketName', 'InvalidObjectName'];

const FS_NOT_FOUND_CODES = ['ENOENT'];
const FS_ACCESS_DENIED_CODES = ['EACCES', 'EPERM'];
const FS_BAD_REQUEST_CODES = ['EISDIR', 'ENOTDIR', 'ENOTEMPTY'];

function getErrorCode(error: unknown): string {
  if (error && typeof error === 'object') {
    if ('code' in error && typeof error.code === 'string') {
      return error.code;
    }
  }
  return '';
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String(error.message);
  }
  return 'Unknown error';
}

function isConnectionError(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const code = getErrorCode(error);
    if (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND'].includes(code)) {
      return true;
    }
    if (error instanceof Error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('connect') || msg.includes('network') || msg.includes('timeout')) {
        return true;
      }
    }
  }
  return false;
}

export function handleStorageError(error: unknown, context: string): never {
  const code = getErrorCode(error);
  const message = getErrorMessage(error);

  if (NOT_FOUND_CODES.includes(code) || FS_NOT_FOUND_CODES.includes(code)) {
    throw new NotFoundException(`${context}: Not found`);
  }

  if (ACCESS_DENIED_CODES.includes(code) || FS_ACCESS_DENIED_CODES.includes(code)) {
    throw new ForbiddenException(`${context}: Access denied`);
  }

  if (BAD_REQUEST_CODES.includes(code) || FS_BAD_REQUEST_CODES.includes(code)) {
    throw new BadRequestException(`${context}: ${message}`);
  }

  if (isConnectionError(error)) {
    throw new ServiceUnavailableException('Storage service unavailable');
  }

  throw new InternalServerErrorException(`${context}: ${message}`);
}

export function isNotFoundError(error: unknown): boolean {
  const code = getErrorCode(error);
  return NOT_FOUND_CODES.includes(code) || FS_NOT_FOUND_CODES.includes(code);
}
