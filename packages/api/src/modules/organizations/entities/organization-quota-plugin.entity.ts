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
import { OrganizationQuota } from './organization-quota.entity';
import { PluginIdEnum } from '../../plugins/constants/plugin.constants';

@Entity('organization_quota_plugins')
@Index(['organizationQuota', 'pluginId'], { unique: true })
export class OrganizationQuotaPlugin {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => OrganizationQuota,
    (quota) => quota.plugins,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'organization_quota_id' })
  organizationQuota: OrganizationQuota;

  @Column({ type: 'enum', enum: PluginIdEnum })
  pluginId: PluginIdEnum;

  @Column({ type: 'boolean', default: true })
  isProvisioned: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  provisionedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
