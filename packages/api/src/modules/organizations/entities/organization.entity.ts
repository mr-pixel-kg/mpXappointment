import { Expose } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BookingInstance } from '../../booking-registry/entities/booking-instance.entity';
import { OrganizationInvitation } from '../../invitations/entities/organization-invitation.entity';
import { Media } from '../../media/entities/media.entity';
import { Membership } from '../../memberships/entities/membership.entity';
import { OrganizationPluginConfig } from '../../plugins/entities/organization-plugin-config.entity';
import { OrganizationQuota } from './organization-quota.entity';

@Entity('organizations')
@Index(['slug'], { unique: true, where: '"deletedAt" IS NULL' })
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  slug: string;

  @OneToOne(() => Media, { nullable: true, eager: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'logo_id' })
  logo: Media | null;

  @OneToMany(
    () => Membership,
    (membership) => membership.organization,
  )
  memberships: Membership[];

  @OneToMany(
    () => OrganizationInvitation,
    (invitation) => invitation.organization,
  )
  invitations: OrganizationInvitation[];

  @OneToMany(
    () => OrganizationPluginConfig,
    (config) => config.organization,
  )
  pluginConfigs: OrganizationPluginConfig[];

  @OneToMany(
    () => BookingInstance,
    (instance) => instance.organization,
  )
  bookingInstances: BookingInstance[];

  @OneToOne(
    () => OrganizationQuota,
    (quota) => quota.organization,
    { eager: true },
  )
  quota?: OrganizationQuota | null;

  @Expose()
  get paid(): boolean {
    return !!this.quota;
  }

  @Expose()
  get apiKeysEnabled(): boolean {
    return !!this.quota?.isActive && !!this.quota?.apiKeysEnabled;
  }

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt?: Date;
}
