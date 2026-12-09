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

import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Form } from '../../forms/entities/form.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { User } from '../../users/entities/user.entity';

export enum SlugRedirectSegment {
  ORGANIZATION = 'organization',
  CALENDAR = 'calendar',
  BOOKING_FORM = 'booking_form',
}

export enum SlugRedirectOrigin {
  AUTO = 'auto',
  MANUAL = 'manual',
}

@Entity('slug_redirects')
@Index('UQ_slug_redirects_organization', ['sourceSlug'], {
  unique: true,
  where: `"segment" = 'organization'`,
})
@Index('UQ_slug_redirects_calendar', ['organization', 'sourceSlug'], {
  unique: true,
  where: `"segment" = 'calendar'`,
})
@Index('UQ_slug_redirects_booking_form_in_calendar', ['scopeCalendar', 'sourceSlug'], {
  unique: true,
  where: `"segment" = 'booking_form' AND "scopeCalendarId" IS NOT NULL`,
})
@Index('UQ_slug_redirects_booking_form_in_organization', ['organization', 'sourceSlug'], {
  unique: true,
  where: `"segment" = 'booking_form' AND "scopeCalendarId" IS NULL`,
})
@Check(
  'CHK_slug_redirects_target',
  `("segment" = 'organization' AND "scopeCalendarId" IS NULL AND "targetCalendarId" IS NULL AND "targetCalendarFormId" IS NULL AND "targetFormId" IS NULL) OR ("segment" = 'calendar' AND "scopeCalendarId" IS NULL AND "targetCalendarId" IS NOT NULL AND "targetCalendarFormId" IS NULL AND "targetFormId" IS NULL) OR ("segment" = 'booking_form' AND "targetCalendarId" IS NULL AND (("targetCalendarFormId" IS NOT NULL AND "targetFormId" IS NULL AND "scopeCalendarId" IS NOT NULL) OR ("targetFormId" IS NOT NULL AND "targetCalendarFormId" IS NULL AND "scopeCalendarId" IS NULL)))`,
)
export class SlugRedirect {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'enum', enum: SlugRedirectSegment })
  segment: SlugRedirectSegment;

  @Column({ type: 'varchar', length: 100 })
  sourceSlug: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'organizationId' })
  organization: Organization;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'scopeCalendarId' })
  scopeCalendar: Calendar | null;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'targetCalendarId' })
  targetCalendar: Calendar | null;

  @ManyToOne(() => CalendarForm, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'targetCalendarFormId' })
  targetCalendarForm: CalendarForm | null;

  @ManyToOne(() => Form, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'targetFormId' })
  targetForm: Form | null;

  @Column({ type: 'enum', enum: SlugRedirectOrigin, default: SlugRedirectOrigin.AUTO })
  origin: SlugRedirectOrigin;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'int', default: 0 })
  hitCount: number;

  @Column({ type: 'timestamptz', nullable: true })
  lastHitAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
