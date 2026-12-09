import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { GroupBookingLink } from '../../group-booking-links/entities/group-booking-link.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { Appointment } from './appointment.entity';

@Entity('appointment_groups')
export class AppointmentGroup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ManyToOne(() => GroupBookingLink, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'groupBookingLinkId' })
  groupBookingLink: GroupBookingLink | null;

  @ManyToOne(() => Calendar, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'hostCalendarId' })
  hostCalendar: Calendar | null;

  @Column({ type: 'boolean', default: false })
  hostSyncConnected: boolean;

  @OneToMany(
    () => Appointment,
    (appointment) => appointment.group,
  )
  appointments: Appointment[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
