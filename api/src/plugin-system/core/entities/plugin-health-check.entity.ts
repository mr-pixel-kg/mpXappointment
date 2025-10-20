import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { PluginActivationEntity } from './plugin-activation.entity';

export enum HealthCheckStatus {
  HEALTHY = 'healthy',
  DEGRADED = 'degraded',
  UNHEALTHY = 'unhealthy',
  UNKNOWN = 'unknown',
}

@Entity('plugin_health_checks')
@Index(['checkedAt'])
@Index(['status'])
export class PluginHealthCheck {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PluginActivationEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activation_id' })
  activation: PluginActivationEntity;

  @Column({
    name: 'status',
    type: 'enum',
    enum: HealthCheckStatus,
    default: HealthCheckStatus.UNKNOWN,
  })
  status: HealthCheckStatus;

  @Column({ name: 'message', type: 'text', nullable: true })
  message?: string;

  @Column({ name: 'response_time_ms', type: 'integer', nullable: true })
  responseTimeMs?: number;

  @Column({ name: 'error_details', type: 'jsonb', nullable: true })
  errorDetails?: Record<string, any>;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ name: 'checked_at' })
  checkedAt: Date;
}
