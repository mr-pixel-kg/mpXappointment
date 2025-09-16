import { registerAs } from '@nestjs/config';
import { StorageProviderType } from '@/file-storage/interfaces/file-storage.interface';
import { parseProviderConfig } from '@/file-storage/provider.registry';

export default registerAs('file-storage', () => {
  const storageType = process.env.API_FILE_STORAGE_TYPE as StorageProviderType;

  if (!storageType) {
    return { type: undefined };
  }

  const providerConfig = parseProviderConfig(storageType, process.env);

  return {
    type: storageType,
    config: providerConfig,
  };
});
