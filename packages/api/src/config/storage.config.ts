import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

import { DEFAULT_STORAGE_BUCKET } from '../storage/constants/storage.constants';
import { toBoolean, toInt } from './transforms';

export enum StorageProvider {
  Minio = 'minio',
  Local = 'local',
}

const isMinioProvider = () => process.env.API_STORAGE_PROVIDER !== 'local';
const isLocalProvider = () => process.env.API_STORAGE_PROVIDER === 'local';

export class StorageConfig {
  @IsEnum(StorageProvider)
  @Transform(({ value }: { value: unknown }) =>
    value ? (value as StorageProvider) : StorageProvider.Minio,
  )
  API_STORAGE_PROVIDER: StorageProvider = StorageProvider.Minio;

  @IsString()
  @Transform(({ value }: { value: unknown }) => (value as string) || DEFAULT_STORAGE_BUCKET)
  API_STORAGE_BUCKET: string = DEFAULT_STORAGE_BUCKET;

  @IsString()
  @IsOptional()
  API_CDN_URL?: string;

  @ValidateIf(isLocalProvider)
  @IsString()
  @IsNotEmpty()
  API_STORAGE_LOCAL_PATH?: string;

  @ValidateIf(isLocalProvider)
  @IsString()
  @IsOptional()
  API_STORAGE_LOCAL_BASE_URL?: string;

  @ValidateIf(isMinioProvider)
  @IsString()
  @IsNotEmpty()
  API_MINIO_HOST: string;

  @ValidateIf(isMinioProvider)
  @IsInt()
  @Min(0)
  @Max(65_535)
  @Transform(({ value }) => toInt(value, 9000))
  API_MINIO_PORT: number = 9000;

  @ValidateIf(isMinioProvider)
  @IsString()
  @IsNotEmpty()
  API_MINIO_USER: string;

  @ValidateIf(isMinioProvider)
  @IsString()
  @IsNotEmpty()
  API_MINIO_PASSWORD: string;

  @ValidateIf(isMinioProvider)
  @IsBoolean()
  @Transform(({ value }) => toBoolean(value, false))
  API_MINIO_USE_SSL: boolean = false;
}
