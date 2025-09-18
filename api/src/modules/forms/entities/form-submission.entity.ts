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

@Entity('form_submissions')
@Index(['formId'])
@Index(['status'])
@Index(['submittedAt'])
export class FormSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'form_id' })
  formId: string;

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
    default: SubmissionStatus.DRAFT,
  })
  status: SubmissionStatus;

  @Column({ name: 'submitted_at', type: 'timestamp', nullable: true })
  submittedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @OneToOne('Appointment', 'formSubmission', { nullable: true })
  appointment?: any;

  @UpdateDateColumn()
  updatedAt: Date;
}
