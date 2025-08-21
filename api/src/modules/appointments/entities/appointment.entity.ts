import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { BookingSource } from '@/modules/appointments/dto/booking-meta.dto';
import { FormSubmission } from '@/modules/forms/entities/form-submission.entity';

export enum AppointmentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

@Entity('appointments')
@Index(['start', 'end'])
@Index(['status'])
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('timestamp')
  start: Date;

  @Column('timestamp')
  end: Date;

  @ManyToOne(() => Calendar, (calendar) => calendar.appointments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  calendar: Calendar;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status: AppointmentStatus;

  @Column({ type: 'varchar', nullable: true })
  confirmationToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  confirmationExpiresAt?: Date;

  @Column({ type: 'varchar', nullable: true })
  ip?: string;

  @Column({ type: 'varchar', nullable: true })
  deviceType?: string;

  @Column({ type: 'varchar', nullable: true })
  userAgent?: string;

  @Column({
    type: 'enum',
    enum: BookingSource,
    nullable: true,
  })
  source?: BookingSource;

  @Column({ type: 'varchar', nullable: true })
  ulmCode?: string;

  @Column({ type: 'jsonb', nullable: true })
  formStepsData?: Record<string, any>;

  @Column({ type: 'varchar', nullable: true })
  cancellationReason?: string;

  @OneToOne(() => FormSubmission, (submission) => submission.appointment, {
    nullable: true,
  })
  @JoinColumn({ name: 'form_submission_id' })
  formSubmission?: FormSubmission;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
