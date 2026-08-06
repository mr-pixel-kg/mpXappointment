import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BookingInstance } from '../../booking-registry/entities/booking-instance.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { FormSubmission } from '../../forms/entities/form-submission.entity';
import { AppointmentStatus } from '../enums/appointment-status.enum';
import { AppointmentTimeKind } from '../enums/appointment-time-kind.enum';

export interface AttendeeInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}

@Entity('appointments')
@Index(['start', 'end'])
@Index(['status'])
@Index(['calendar', 'start'])
@Check(
  'CHK_appointments_time_kind_shape',
  `("timeKind" = 'timed' AND "startDate" IS NULL AND "endDate" IS NULL) OR ("timeKind" = 'all_day' AND "startDate" IS NOT NULL AND "endDate" IS NOT NULL AND "endDate" > "startDate")`,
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

  @OneToOne(() => FormSubmission, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'formSubmissionId' })
  formSubmission: FormSubmission | null;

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
