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

  @Column({name: 'start', type: 'timestamp'})
  start: Date;

  @Column({name: 'end', type: 'timestamp'})
  end: Date;

  @ManyToOne(() => Calendar, (calendar) => calendar.appointments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({name: 'calendar_id'})
  calendar: Calendar;

  @Column({
    name: 'status',
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status: AppointmentStatus;

  @Column({ name: 'confirmation_token', type: 'varchar', nullable: true })
  confirmationToken?: string;

  @Column({ name: 'confirmation_expires_at', type: 'timestamp', nullable: true })
  confirmationExpiresAt?: Date;

  @Column({ name: 'ip', type: 'varchar', nullable: true })
  ip?: string;

  @Column({ name: 'device_type', type: 'varchar', nullable: true })
  deviceType?: string;

  @Column({ name: 'user_agent', type: 'varchar', nullable: true })
  userAgent?: string;

  @Column({
    name: 'source',
    type: 'enum',
    enum: BookingSource,
    nullable: true,
  })
  source?: BookingSource;

  @Column({ name: 'ulm_code', type: 'varchar', nullable: true })
  ulmCode?: string;

  @Column({ name: 'form_steps_data', type: 'jsonb', nullable: true })
  formStepsData?: Record<string, any>;

  @Column({ name: 'cancellation_reason', type: 'varchar', nullable: true })
  cancellationReason?: string;

  @OneToOne(() => FormSubmission, (submission) => submission.appointment, {
    nullable: true,
  })
  @JoinColumn({ name: 'form_submission_id' })
  formSubmission?: FormSubmission;

  @CreateDateColumn({name: 'created_at'})
  createdAt: Date;

  @UpdateDateColumn({name: 'updated_at'})
  updatedAt: Date;
}
