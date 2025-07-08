import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { OrganizationProfilePicture } from './organization-pfp.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { Exclude } from 'class-transformer';

@Entity('organizations')
@Index(['name'])
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: true })
  isActive: boolean;

  @Column({ length: 50, nullable: true })
  color?: string;

  @Column({ length: 50, default: 'free' })
  plan: string;

  @OneToMany(() => Membership, (membership) => membership.organization, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  memberships: Membership[];

  @OneToOne(() => OrganizationProfilePicture, (pfp) => pfp.organization, {
    cascade: true,
    onDelete: 'SET NULL',
    eager: true,
    nullable: true,
  })
  @JoinColumn()
  profilePicture?: OrganizationProfilePicture;

  @OneToMany(() => Calendar, (calendar) => calendar.organization)
  @Exclude()
  calendars: Calendar[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
