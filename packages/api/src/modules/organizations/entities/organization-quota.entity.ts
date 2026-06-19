import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organization } from './organization.entity';
import { OrganizationQuotaPlugin } from './organization-quota-plugin.entity';

@Entity('organization_quotas')
export class OrganizationQuota {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  @Index({ unique: true })
  organization: Organization;

  @Column({ type: 'int', default: 10 })
  maxUsers: number;

  @Column({ type: 'int', default: 5 })
  maxCalendars: number;

  @Column({ type: 'int', default: 5 })
  maxForms: number;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  apiKeysEnabled: boolean;

  @OneToMany(
    () => OrganizationQuotaPlugin,
    (plugin) => plugin.organizationQuota,
    {
      cascade: true,
    },
  )
  plugins: OrganizationQuotaPlugin[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
