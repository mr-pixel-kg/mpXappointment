import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Form } from './form.entity';
import { SubmissionStatus } from '../enums/submission-status.enum';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';

@Entity('form_submissions')
@Index(['status'])
@Index(['submittedAt'])
export class FormSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Form, (form) => form.submissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: Form;

  @Column({ type: 'jsonb' })
  data: any;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @Column({
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.SUBMITTED,
  })
  status: SubmissionStatus;

  @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne(() => Appointment, (appointment) => appointment.formSubmission, {
    nullable: true,
  })
  appointment?: Appointment;

  @UpdateDateColumn()
  updatedAt: Date;
}
