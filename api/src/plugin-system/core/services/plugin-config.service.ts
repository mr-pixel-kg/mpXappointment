import { Injectable } from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { createCipheriv, createDecipheriv, randomBytes, scrypt } from 'crypto';
import { promisify } from 'util';
import { PluginRegistrationEntity } from '../entities/plugin-registration.entity';
import { PluginActivationEntity } from '../entities/plugin-activation.entity';
import { PluginConfigSchema } from '../interfaces/plugin.interface';

const scryptAsync = promisify(scrypt);

export interface ResolvedConfig {
  config: Record<string, any>;
  sources: Record<string, string>;
}

@Injectable()
export class PluginConfigService {
  private readonly algorithm = 'aes-256-gcm';
  private encryptionKey: Buffer | null = null;

  constructor(
    @InjectPinoLogger(PluginConfigService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(PluginRegistrationEntity)
    private readonly registrationRepo: Repository<PluginRegistrationEntity>,
    @InjectRepository(PluginActivationEntity)
    private readonly activationRepo: Repository<PluginActivationEntity>,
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
      this.logger.info('Plugin config encryption initialized');
    } catch (error) {
      this.logger.error('Failed to initialize encryption key', error.stack);
      throw error;
    }
  }

  async resolveConfig(
    pluginId: string,
    organizationId: string,
    calendarId?: string,
  ): Promise<ResolvedConfig> {
    try {
      const result: ResolvedConfig = {
        config: {},
        sources: {},
      };

      const registration = await this.registrationRepo.findOne({
        where: {
          pluginId,
          organization: { id: organizationId },
        },
      });

      if (!registration) {
        this.logger.warn(
          `No registration found for plugin ${pluginId} in org ${organizationId}`,
        );
        return result;
      }

      const sharedConfig = this.decryptConfig(registration.sharedConfig);
      result.config = { ...sharedConfig };
      this.trackSources(result.sources, sharedConfig, 'shared');

      const whereClause: any = {
        pluginId,
        organization: { id: organizationId },
      };

      if (calendarId) {
        whereClause.calendar = { id: calendarId };
      } else {
        whereClause.calendar = IsNull();
      }

      const activation = await this.activationRepo.findOne({
        where: whereClause,
      });

      if (!activation) {
        this.logger.debug(
          `No activation found for plugin ${pluginId} at scope ${calendarId ? 'calendar' : 'organization'}`,
        );
        return result;
      }

      const sharedOverrides = this.decryptConfig(activation.sharedOverrides);
      result.config = { ...result.config, ...sharedOverrides };
      this.trackSources(result.sources, sharedOverrides, 'shared.override');

      const scopeConfig = this.decryptConfig(activation.scopeConfig);
      result.config = { ...result.config, ...scopeConfig };
      this.trackSources(
        result.sources,
        scopeConfig,
        calendarId ? 'calendar' : 'organization',
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to resolve config for plugin ${pluginId}`,
        error.stack,
      );
      throw error;
    }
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
      for (const [key, fieldSchema] of Object.entries(schema)) {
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

    for (const [key, fieldSchema] of Object.entries(schema)) {
      if (fieldSchema.sensitive && sanitized[key] !== undefined) {
        sanitized[key] = '***REDACTED***';
      }
    }

    return sanitized;
  }
}
