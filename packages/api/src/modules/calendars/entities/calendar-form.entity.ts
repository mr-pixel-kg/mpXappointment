import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { BookingLinkPreset } from '../../booking-link-presets/entities/booking-link-preset.entity';
import { Form } from '../../forms/entities/form.entity';
import { FormSubmission } from '../../forms/entities/form-submission.entity';
import { Calendar } from './calendar.entity';

@Entity('calendar_forms')
@Index(['calendar', 'form'])
@Index(['calendar', 'slug'], { unique: true })
export class CalendarForm {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => Calendar,
    (calendar) => calendar.calendarForms,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @ManyToOne(() => Form, { onDelete: 'CASCADE', eager: true })
  @JoinColumn({ name: 'formId' })
  form: Form;

  @Column({ type: 'varchar', length: 100 })
  slug: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  confirmationRequired: boolean;

  @Column({ type: 'boolean', default: false })
  isPromoted: boolean;

  @Column({ type: 'int', nullable: true })
  bufferBeforeMin: number | null;

  @Column({ type: 'int', nullable: true })
  bufferAfterMin: number | null;

  @Column({ type: 'int', nullable: true })
  minBookingNoticeMin: number | null;

  @Column({ type: 'int', nullable: true })
  maxAdvanceBookingDays: number | null;

  @Column({ type: 'boolean', nullable: true })
  allowCancellation: boolean | null;

  @Column({ type: 'int', nullable: true })
  cancellationCutoffMin: number | null;

  @OneToMany(
    () => FormSubmission,
    (submission) => submission.calendarForm,
  )
  submissions: FormSubmission[];

  @OneToMany(
    () => BookingLinkPreset,
    (preset) => preset.calendarForm,
  )
  bookingLinkPresets: BookingLinkPreset[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
