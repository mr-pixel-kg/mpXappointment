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
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { ConflictResolution } from '../interfaces/plugin.interface';

@Entity('calendar_plugin_configurations')
@Unique(['calendarId', 'pluginName'])
@Index(['calendarId', 'enabled'])
export class CalendarPluginConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'calendar_id' })
  @Index()
  calendarId: string;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_id' })
  calendar: Calendar;

  @Column({ name: 'organization_id' })
  @Index()
  organizationId: string;

  @Column({ name: 'plugin_name' })
  pluginName: string;

  @Column({ name: 'plugin_version', nullable: true })
  pluginVersion?: string;

  @Column({ type: 'jsonb', default: '{}' })
  credentials: Record<string, any>;

  @Column({ type: 'jsonb', default: '{}' })
  settings: Record<string, any>;

  @Column({ type: 'jsonb', default: '{}', nullable: true })
  metadata?: Record<string, any>;

  @Column({ default: true })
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

  @Column({
    name: 'conflict_resolution',
    type: 'enum',
    enum: ConflictResolution,
    default: ConflictResolution.ERROR,
  })
  conflictResolution: ConflictResolution;

  @Column({ name: 'created_by', nullable: true })
  createdBy?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
