import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { PluginIdEnum } from '../constants/plugin.constants';
import { OrganizationPluginConfig } from './organization-plugin-config.entity';

@Entity('calendar_plugin_configs')
@Index(['calendar', 'pluginId'], { unique: true })
export class CalendarPluginConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => Calendar,
    (calendar) => calendar.pluginConfigs,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @ManyToOne(
    () => OrganizationPluginConfig,
    (config) => config.calendarPluginConfigs,
    {
      nullable: true,
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'organizationPluginConfigId' })
  organizationPluginConfig: OrganizationPluginConfig | null;

  @Column({ type: 'enum', enum: PluginIdEnum })
  pluginId: PluginIdEnum;

  @Column({ type: 'boolean', default: true })
  isEnabled: boolean;

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, unknown>;

  @Exclude()
  @Column({ type: 'jsonb', default: {} })
  internalData: Record<string, unknown>;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
