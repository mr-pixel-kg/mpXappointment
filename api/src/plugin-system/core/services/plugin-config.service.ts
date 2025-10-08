import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
import { PluginActivationEntity } from '../entities/plugin-activation.entity';
import {
  PluginConfigSchema,
  ConfigInheritanceStrategy,
  PluginHierarchicalConfigSchema,
} from '../interfaces/plugin.interface';

const scryptAsync = promisify(scrypt);

export interface ResolvedConfig {
  config: Record<string, any>;

  hierarchy: {
    organization?: {
      baseConfig: Record<string, any>;
      localConfig: Record<string, any>;
    };
    calendar?: {
      baseConfig: Record<string, any>;
      localConfig: Record<string, any>;
    };
  };

  sources: Record<string, string>;
}

@Injectable()
export class PluginConfigService {
  private readonly logger = new Logger(PluginConfigService.name);
  private readonly algorithm = 'aes-256-gcm';
  private encryptionKey: Buffer | null = null;

  constructor(
    @InjectRepository(PluginActivationEntity)
    private readonly activationRepository: Repository<PluginActivationEntity>,
    private readonly configService: ConfigService,
  ) {
    void this.initializeEncryptionKey();
  }

  private async initializeEncryptionKey() {
    const key = this.configService.get<string>('PLUGIN_CONFIG_ENCRYPTION_KEY');

    if (!key) {
      this.logger.warn(
        'PLUGIN_CONFIG_ENCRYPTION_KEY not set. Sensitive config fields will not be encrypted.',
      );
      return;
    }

    try {
      this.encryptionKey = (await scryptAsync(key, 'salt', 32)) as Buffer;
      this.logger.log('Plugin config encryption initialized');
    } catch (error) {
      this.logger.error('Failed to initialize encryption key', error.stack);
      throw error;
    }
  }

  async resolveHierarchicalConfig(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
    hierarchicalSchema?: PluginHierarchicalConfigSchema,
  ): Promise<ResolvedConfig> {
    try {
      const result: ResolvedConfig = {
        config: {},
        hierarchy: {},
        sources: {},
      };

      const orgActivation = await this.activationRepository.findOne({
        where: {
          pluginId,
          organizationId,
          calendarId: IsNull(),
        },
      });

      if (orgActivation) {
        const decryptedBase = this.decryptConfig(
          orgActivation.baseConfig || {},
        );
        const decryptedLocal = this.decryptConfig(
          orgActivation.localConfig || {},
        );

        result.hierarchy.organization = {
          baseConfig: decryptedBase,
          localConfig: decryptedLocal,
        };

        result.config = this.deepMerge(result.config, decryptedBase);
        this.trackSources(result.sources, decryptedBase, 'org.base');

        result.config = this.deepMerge(result.config, decryptedLocal);
        this.trackSources(result.sources, decryptedLocal, 'org.local');
      }

      if (calendarId) {
        const calActivation = await this.activationRepository.findOne({
          where: {
            pluginId,
            organizationId,
            calendarId,
          },
        });

        if (calActivation) {
          const decryptedBase = this.decryptConfig(
            calActivation.baseConfig || {},
          );
          const decryptedLocal = this.decryptConfig(
            calActivation.localConfig || {},
          );

          result.hierarchy.calendar = {
            baseConfig: decryptedBase,
            localConfig: decryptedLocal,
          };

          const strategy =
            hierarchicalSchema?.inheritanceStrategy ||
            ConfigInheritanceStrategy.MERGE;

          if (strategy === ConfigInheritanceStrategy.OVERRIDE) {
            result.config = this.deepMerge(decryptedBase, decryptedLocal);
            this.trackSources(result.sources, decryptedBase, 'cal.base');
            this.trackSources(result.sources, decryptedLocal, 'cal.local');
          } else if (strategy === ConfigInheritanceStrategy.INHERIT_ONLY) {
            const newFields = this.deepMerge(decryptedBase, decryptedLocal);
            for (const key of Object.keys(newFields)) {
              if (!(key in result.config)) {
                result.config[key] = newFields[key];
                result.sources[key] =
                  key in decryptedLocal ? 'cal.local' : 'cal.base';
              }
            }
          } else {
            result.config = this.deepMerge(result.config, decryptedBase);
            this.trackSources(result.sources, decryptedBase, 'cal.base');

            result.config = this.deepMerge(result.config, decryptedLocal);
            this.trackSources(result.sources, decryptedLocal, 'cal.local');
          }
        }
      }

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to resolve hierarchical config for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
  }

  async getPluginConfig(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
    hierarchicalSchema?: PluginHierarchicalConfigSchema,
  ): Promise<Record<string, any>> {
    const resolved = await this.resolveHierarchicalConfig(
      pluginId,
      organizationId,
      calendarId,
      hierarchicalSchema,
    );
    return resolved.config;
  }

  private deepMerge(
    target: Record<string, any>,
    source: Record<string, any>,
  ): Record<string, any> {
    const result = { ...target };

    for (const key in source) {
      if (source[key] === null) {
        delete result[key];
      } else if (
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        !Array.isArray(target[key])
      ) {
        result[key] = this.deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }

    return result;
  }

  private trackSources(
    sources: Record<string, string>,
    config: Record<string, any>,
    source: string,
  ): void {
    for (const key of Object.keys(config)) {
      sources[key] = source;
    }
  }

  encryptConfig(
    config: Record<string, any>,
    schema?: PluginConfigSchema,
  ): Record<string, any> {
    if (!this.encryptionKey || !schema) {
      return config;
    }

    const encrypted = { ...config };

    try {
      for (const [key, fieldSchema] of Object.entries(
        schema.properties || {},
      )) {
        if (fieldSchema.sensitive && encrypted[key] !== undefined) {
          encrypted[key] = this.encrypt(String(encrypted[key]));
        }
      }

      return encrypted;
    } catch (error) {
      this.logger.error('Failed to encrypt config', error.stack);
      throw error;
    }
  }

  private decryptConfig(config: Record<string, any>): Record<string, any> {
    if (!this.encryptionKey) {
      return config;
    }

    const decrypted = { ...config };

    try {
      for (const [key, value] of Object.entries(decrypted)) {
        if (typeof value === 'string' && this.isEncrypted(value)) {
          try {
            decrypted[key] = this.decrypt(value);
          } catch {
            this.logger.warn(
              `Failed to decrypt field ${key}, returning encrypted value`,
            );
          }
        }
      }

      return decrypted;
    } catch (error) {
      this.logger.error('Failed to decrypt config', error.stack);
      throw error;
    }
  }

  private encrypt(plaintext: string): string {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }

    const iv = randomBytes(16);
    const cipher = createCipheriv(this.algorithm, this.encryptionKey, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return `enc:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  private decrypt(ciphertext: string): string {
    if (!this.encryptionKey) {
      throw new Error('Encryption key not initialized');
    }

    if (!this.isEncrypted(ciphertext)) {
      throw new Error('Value is not encrypted');
    }

    const parts = ciphertext.split(':');
    if (parts.length !== 4) {
      throw new Error('Invalid encrypted value format');
    }

    const [, ivHex, authTagHex, encrypted] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = createDecipheriv(this.algorithm, this.encryptionKey, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  private isEncrypted(value: string): boolean {
    return typeof value === 'string' && value.startsWith('enc:');
  }

  sanitizeConfigForLogging(
    config: Record<string, any>,
    schema?: PluginConfigSchema,
  ): Record<string, any> {
    if (!schema) {
      return config;
    }

    const sanitized = { ...config };

    for (const [key, fieldSchema] of Object.entries(schema.properties || {})) {
      if (fieldSchema.sensitive && sanitized[key] !== undefined) {
        sanitized[key] = '***REDACTED***';
      }
    }

    return sanitized;
  }

  async updateConfig(
    pluginId: string,
    organizationId: string,
    calendarId: string | undefined,
    baseConfig: Record<string, any>,
    localConfig: Record<string, any>,
    hierarchicalSchema?: PluginHierarchicalConfigSchema,
  ): Promise<void> {
    try {
      const encryptedBase = this.encryptConfig(
        baseConfig,
        hierarchicalSchema?.baseConfigSchema,
      );
      const encryptedLocal = this.encryptConfig(
        localConfig,
        hierarchicalSchema?.scopedConfigSchema,
      );

      await this.activationRepository.update(
        {
          pluginId,
          organizationId,
          calendarId: calendarId === undefined ? (IsNull() as any) : calendarId,
        },
        {
          baseConfig: encryptedBase,
          localConfig: encryptedLocal,
          updatedAt: new Date(),
        },
      );
    } catch (error) {
      this.logger.error(
        `Failed to update config for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
  }
}
