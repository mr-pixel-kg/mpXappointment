import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { SubmissionStatus } from '../enums/submission-status.enum';

export interface ExtractedFields {
  startTime?: string;
  endTime?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  appointmentType?: string;
  notes?: string;
  location?: string;
  company?: string;
  title?: string;
  salutation?: string;
  jobTitle?: string;
  website?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  [key: string]: unknown;
}

export interface SubmissionMetadata {
  ip?: string;
  userAgent?: string;
  deviceType?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  locale?: string;
  timezone?: string;
  [key: string]: unknown;
}

@Entity('form_submissions')
@Index(['status'])
@Index(['submittedAt'])
@Index(['calendarForm'])
export class FormSubmission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => CalendarForm,
    (calendarForm) => calendarForm.submissions,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'calendarFormId' })
  calendarForm: CalendarForm;

  @Column({ type: 'jsonb' })
  data: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  extractedFields: ExtractedFields | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: SubmissionMetadata | null;

  @Column({
    type: 'enum',
    enum: SubmissionStatus,
    default: SubmissionStatus.SUBMITTED,
  })
  status: SubmissionStatus;

  @Column({ type: 'timestamptz', nullable: true })
  submittedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
