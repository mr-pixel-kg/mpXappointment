import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { User } from '../../users/entities/user.entity';
import { GroupBookingTitleMode } from '../enums/group-booking-title-mode.enum';
import { GroupBookingLinkParticipant } from './group-booking-link-participant.entity';

@Entity('group_booking_links')
@Index(['organization', 'createdAt'])
export class GroupBookingLink {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ManyToOne(() => CalendarForm, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'hostCalendarFormId' })
  hostCalendarForm: CalendarForm;

  @OneToMany(
    () => GroupBookingLinkParticipant,
    (participant) => participant.link,
    { cascade: ['insert'] },
  )
  participants: GroupBookingLinkParticipant[];

  @Column({ type: 'varchar', length: 16, unique: true })
  token: string;

  @Column({ type: 'enum', enum: GroupBookingTitleMode, default: GroupBookingTitleMode.AUTO })
  titleMode: GroupBookingTitleMode;

  @Column({ type: 'varchar', length: 200, nullable: true })
  customTitle: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  showAvatars: boolean;

  @Column({ type: 'int', default: 0 })
  bookingCount: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastBookedAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
