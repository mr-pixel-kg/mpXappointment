import { Type } from '@nestjs/common';
import Joi from 'joi';
import {
  StorageProviderType,
  IFileStorageProvider,
} from './interfaces/file-storage.interface';
import { MinioProvider } from './providers/minio.provider';
import { LocalProvider } from './providers/local.provider';

export interface IFileStorageProviderClass extends Type<IFileStorageProvider> {
  readonly schema: Joi.ObjectSchema;
  parseConfig(env: Record<string, any>): any;
}

export const PROVIDER_REGISTRY: Record<
  StorageProviderType,
  IFileStorageProviderClass
> = {
  [StorageProviderType.MINIO]: MinioProvider as IFileStorageProviderClass,
  [StorageProviderType.LOCAL]: LocalProvider as IFileStorageProviderClass,
};

export function getRegisteredProviderTypes(): StorageProviderType[] {
  return Object.keys(PROVIDER_REGISTRY) as StorageProviderType[];
}

export function getAllProviderSchemas(): Joi.ObjectSchema {
  const selectedType = process.env.API_FILE_STORAGE_TYPE as StorageProviderType;

  if (!selectedType || !PROVIDER_REGISTRY[selectedType]) {
    return Joi.object();
  }

  return PROVIDER_REGISTRY[selectedType].schema;
}

export function parseProviderConfig(
  type: StorageProviderType,
  env: Record<string, any>,
): any {
  const provider = PROVIDER_REGISTRY[type];
  if (!provider) {
    throw new Error(`Unknown storage provider: ${type}`);
  }
  return provider.parseConfig(env);
}
