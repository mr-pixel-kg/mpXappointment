import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PluginConfig } from './plugin-config.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';

@Entity('plugin_sync_logs')
@Index(['pluginConfigId', 'createdAt'])
@Index(['organizationId', 'createdAt'])
@Index(['appointmentId'])
export class PluginSyncLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'plugin_config_id' })
  pluginConfigId: string;

  @Column({ name: 'organization_id' })
  @Index()
  organizationId: string;

  @Column({ name: 'appointment_id' })
  appointmentId: string;

  @Column({ name: 'external_id', nullable: true })
  externalId?: string;

  @Column({ name: 'operation_type' })
  operationType: 'create' | 'update' | 'delete' | 'fetch';

  @Column({ name: 'sync_status' })
  syncStatus: 'success' | 'failure' | 'warning' | 'pending' | 'retrying';

  @Column({ name: 'message', type: 'text', nullable: true })
  message?: string;

  @Column({ name: 'errors', type: 'jsonb', nullable: true })
  errors?: string[];

  @Column({ name: 'warnings', type: 'jsonb', nullable: true })
  warnings?: string[];

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @Column({ name: 'response_time_ms', nullable: true })
  responseTimeMs?: number;

  @Column({ name: 'retry_attempt', default: 0 })
  retryAttempt: number;

  @Column({ name: 'retry_after', nullable: true })
  retryAfter?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => PluginConfig)
  @JoinColumn({ name: 'plugin_config_id' })
  pluginConfig: PluginConfig;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => Appointment)
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;
}
