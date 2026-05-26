import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { Appointment } from '../../appointments/entities/appointment.entity';
import { AvailabilityOverride } from '../../calendar-availability/entities/availability-override.entity';
import { AvailabilitySchedule } from '../../calendar-availability/entities/availability-schedule.entity';
import { Media } from '../../media/entities/media.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { CalendarPluginConfig } from '../../plugins/entities/calendar-plugin-config.entity';
import { CalendarTag } from '../../tags/entities/calendar-tag.entity';
import { CalendarForm } from './calendar-form.entity';
import { CalendarMember } from './calendar-member.entity';

@Entity('calendars')
@Index(['organization.id', 'slug'], { unique: true })
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  slug: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 7, nullable: true })
  color: string | null;

  @Column({
    type: 'enum',
    enum: CalendarVisibility,
    default: CalendarVisibility.PRIVATE,
  })
  visibility: CalendarVisibility;

  @Column({ type: 'varchar', length: 100, default: 'UTC' })
  timezone: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  bufferBeforeMin: number;

  @Column({ type: 'int', default: 0 })
  bufferAfterMin: number;

  @Column({ type: 'int', default: 0 })
  minBookingNoticeMin: number;

  @Column({ type: 'int', nullable: true })
  maxAdvanceBookingDays: number | null;

  @Column({ type: 'boolean', default: true })
  allowCancellation: boolean;

  @Column({ type: 'int', nullable: true })
  cancellationCutoffMin: number | null;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @OneToMany(
    () => CalendarMember,
    (member) => member.calendar,
  )
  members: CalendarMember[];

  @OneToMany(
    () => AvailabilitySchedule,
    (schedule) => schedule.calendar,
  )
  availabilitySchedules: AvailabilitySchedule[];

  @OneToMany(
    () => AvailabilityOverride,
    (override) => override.calendar,
  )
  availabilityOverrides: AvailabilityOverride[];

  @OneToOne(() => Media, { nullable: true, eager: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'avatar_id' })
  avatar: Media | null;

  @OneToMany(
    () => CalendarForm,
    (calendarForm) => calendarForm.calendar,
  )
  calendarForms: CalendarForm[];

  @OneToMany(
    () => Appointment,
    (appointment) => appointment.calendar,
  )
  appointments: Appointment[];

  @OneToMany(
    () => CalendarTag,
    (ct) => ct.calendar,
  )
  tags: CalendarTag[];

  @OneToMany(
    () => CalendarPluginConfig,
    (config) => config.calendar,
  )
  pluginConfigs: CalendarPluginConfig[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
