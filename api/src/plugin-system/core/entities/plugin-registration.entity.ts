import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';

@Entity('plugin_registrations')
@Index(['pluginId', 'organization'], { unique: true })
export class PluginRegistrationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'plugin_id' })
  pluginId: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @Column({ name: 'shared_config', type: 'jsonb', default: {} })
  sharedConfig: Record<string, any>;

  @CreateDateColumn({ name: 'registered_at' })
  registeredAt: Date;
}
