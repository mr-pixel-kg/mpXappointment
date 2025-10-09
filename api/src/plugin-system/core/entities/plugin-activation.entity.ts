import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { PluginScope } from '../interfaces/plugin.interface';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { PluginRegistrationEntity } from './plugin-registration.entity';

@Entity('plugin_activations')
@Index(['pluginId', 'organization', 'calendar'], { unique: true })
@Index(['organization', 'enabled'])
@Index(['pluginId', 'enabled'])
export class PluginActivationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => PluginRegistrationEntity, {
    onDelete: 'CASCADE',
    nullable: true,
  })
  @JoinColumn({ name: 'registration_id' })
  registration?: PluginRegistrationEntity;

  @Column({ name: 'plugin_id' })
  pluginId: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'calendar_id' })
  calendar?: Calendar;

  @Column({
    type: 'enum',
    enum: PluginScope,
  })
  scope: PluginScope;

  @Column({ name: 'scope_config', type: 'jsonb', default: {} })
  scopeConfig: Record<string, any>;

  @Column({ name: 'shared_overrides', type: 'jsonb', default: {} })
  sharedOverrides: Record<string, any>;

  @Column({ default: true })
  enabled: boolean;

  @CreateDateColumn({ name: 'activated_at' })
  activatedAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'last_health_check_at', type: 'timestamp', nullable: true })
  lastHealthCheckAt?: Date;

  @Column({ name: 'last_health_check_result', type: 'jsonb', nullable: true })
  lastHealthCheckResult?: {
    healthy: boolean;
    message?: string;
    checkedAt: Date;
  };
}
