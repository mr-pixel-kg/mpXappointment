import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  Unique,
} from 'typeorm';
import { Calendar } from './calendar.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { Exclude } from 'class-transformer';

export enum ContributorRole {
  CREATOR = 'creator',
  MANAGER = 'manager',
  CONTRIBUTOR = 'contributor',
  SPECTATOR = 'spectator',
}

@Entity('contributors')
@Unique(['calendar', 'membership'])
export class Contributor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, (calendar) => calendar.contributors, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'calendar_id' })
  @Exclude()
  calendar: Calendar;

  @ManyToOne(() => Membership, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'membership_id' })
  membership: Membership;

  @Column({ name: 'role', type: 'enum', enum: ContributorRole, nullable: true })
  role?: ContributorRole;
}
