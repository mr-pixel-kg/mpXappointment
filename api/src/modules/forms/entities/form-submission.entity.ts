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
@Index(['form_id'])
export class FormSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Form, (form) => form.submissions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form: Form;

  @Column({ name: 'data', type: 'jsonb' })
  data: any;

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: any;

  @Column({
    name: 'status',
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.SUBMITTED,
  })
  status: SubmissionStatus;

  @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @CreateDateColumn({name: 'created_at'})
  createdAt: Date;

  @OneToOne(() => Appointment, (appointment) => appointment.formSubmission, {
    nullable: true,
  })
  appointment?: Appointment;

  @UpdateDateColumn({name: 'updated_at'})
  updatedAt: Date;
}
