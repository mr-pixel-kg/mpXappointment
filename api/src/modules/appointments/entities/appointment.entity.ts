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

  @Column({ name: 'start', type: 'timestamp' })
  start: Date;

  @Column({ name: 'end', type: 'timestamp' })
  end: Date;

  @ManyToOne(() => Calendar, (calendar) => calendar.appointments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'calendar_id' })
  calendar: Calendar;

  @Column({
    name: 'status',
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status: AppointmentStatus;

  @OneToOne(() => FormSubmission, (submission) => submission.appointment, {
    nullable: true,
  })
  @JoinColumn({ name: 'form_submission_id' })
  formSubmission?: FormSubmission;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
