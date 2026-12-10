import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BookingInstance } from '../../booking-registry/entities/booking-instance.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { FormSubmission } from '../../forms/entities/form-submission.entity';
import { AppointmentGroupRole } from '../enums/appointment-group-role.enum';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import { AppointmentTimeKind } from '../enums/appointment-time-kind.enum';
import { AppointmentGroup } from './appointment-group.entity';

export interface AttendeeInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  salutation?: string;
  company?: string;
  jobTitle?: string;
  website?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

@Entity('appointments')
@Index(['start', 'end'])
@Index(['status'])
@Index(['calendar', 'start'])
@Check(
  'CHK_appointments_time_kind_shape',
  `("timeKind" = 'timed' AND "startDate" IS NULL AND "endDate" IS NULL) OR ("timeKind" = 'all_day' AND "startDate" IS NOT NULL AND "endDate" IS NOT NULL AND "endDate" > "startDate")`,
)
@Check(
  'CHK_appointments_group_shape',
  `("groupId" IS NULL AND "groupRole" IS NULL) OR ("groupId" IS NOT NULL AND "groupRole" IS NOT NULL)`,
)
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'timestamptz' })
  start: Date;

  @Column({ type: 'timestamptz' })
  end: Date;

  @Column({
    type: 'enum',
    enum: AppointmentTimeKind,
    default: AppointmentTimeKind.TIMED,
  })
  timeKind: AppointmentTimeKind;

  @Column({ type: 'date', nullable: true })
  startDate: string | null;

  @Column({ type: 'date', nullable: true })
  endDate: string | null;

  @ManyToOne(
    () => Calendar,
    (calendar) => calendar.appointments,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.PENDING,
  })
  status: AppointmentStatus;

  @ManyToOne(() => FormSubmission, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'formSubmissionId' })
  @Index()
  formSubmission: FormSubmission | null;

  @ManyToOne(
    () => AppointmentGroup,
    (group) => group.appointments,
    { nullable: true, onDelete: 'NO ACTION' },
  )
  @JoinColumn({ name: 'groupId' })
  @Index()
  group: AppointmentGroup | null;

  @Column({ type: 'enum', enum: AppointmentGroupRole, nullable: true })
  groupRole: AppointmentGroupRole | null;

  @ManyToOne(() => BookingInstance, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'bookingInstanceId' })
  bookingInstance: BookingInstance | null;

  @Column({ type: 'jsonb', nullable: true })
  attendeeInfo: AttendeeInfo | null;

  @Column({ type: 'text', nullable: true })
  cancellationReason: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  cancelledAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  confirmedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
