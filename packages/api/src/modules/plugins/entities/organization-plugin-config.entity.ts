import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Organization } from '../../organizations/entities/organization.entity';
import { PluginIdEnum } from '../constants/plugin.constants';
import { CalendarPluginConfig } from './calendar-plugin-config.entity';

@Entity('organization_plugin_configs')
@Index(['organization', 'pluginId'], { unique: true })
export class OrganizationPluginConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => Organization,
    (org) => org.pluginConfigs,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @Column({ type: 'enum', enum: PluginIdEnum })
  pluginId: PluginIdEnum;

  @Column({ type: 'boolean', default: false })
  isEnabled: boolean;

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, unknown>;

  @Exclude()
  @Column({ type: 'jsonb', default: {} })
  internalData: Record<string, unknown>;

  @OneToMany(
    () => CalendarPluginConfig,
    (config) => config.organizationPluginConfig,
  )
  calendarPluginConfigs: CalendarPluginConfig[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
