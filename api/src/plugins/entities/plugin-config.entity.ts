import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { User } from '@/modules/users/entities/user.entity';

@Entity('plugin_configurations')
@Unique(['organizationId', 'pluginName'])
@Index(['organizationId', 'enabled'])
export class PluginConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'organization_id' })
  @Index()
  organizationId: string;

  @Column({ name: 'plugin_name' })
  pluginName: string;

  @Column({ name: 'plugin_version', nullable: true })
  pluginVersion?: string;

  @Column({ name: 'credentials', type: 'jsonb', default: '{}' })
  credentials: Record<string, any>;

  @Column({ name: 'settings', type: 'jsonb', default: '{}' })
  settings: Record<string, any>;

  @Column({ name: 'metadata', type: 'jsonb', default: '{}', nullable: true })
  metadata?: Record<string, any>;

  @Column({ name: 'enabled', default: true })
  enabled: boolean;

  @Column({ name: 'last_error', nullable: true })
  lastError?: string;

  @Column({ name: 'last_error_at', nullable: true })
  lastErrorAt?: Date;

  @Column({ name: 'retry_count', default: 0 })
  retryCount: number;

  @Column({ name: 'max_retries', default: 3 })
  maxRetries: number;

  @Column({ name: 'health_status', default: 'unknown' })
  healthStatus: 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

  @Column({ name: 'created_by', nullable: true })
  createdBy?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'created_by' })
  createdByUser?: User;
}
