import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { PluginScope } from '../interfaces/plugin.interface';

@Entity('plugin_activations')
@Index(['pluginId', 'organizationId', 'calendarId'], { unique: true })
@Index(['organizationId', 'enabled'])
@Index(['pluginId', 'enabled'])
export class PluginActivationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  pluginId: string;

  @Column()
  @Index()
  organizationId: string;

  @Column({ nullable: true })
  calendarId?: string;

  @Column({
    type: 'enum',
    enum: PluginScope,
  })
  scope: PluginScope;

  @Column({ type: 'jsonb', default: {} })
  baseConfig: Record<string, any>;

  @Column({ type: 'jsonb', default: {} })
  localConfig: Record<string, any>;

  @Column({ default: true })
  enabled: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastHealthCheckAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  lastHealthCheckResult?: {
    healthy: boolean;
    message?: string;
    checkedAt: Date;
  };
}
