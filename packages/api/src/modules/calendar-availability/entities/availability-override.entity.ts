import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { AvailabilityOverrideTimeKind } from '../enums/availability-override-time-kind.enum';

@Entity('availability_overrides')
@Index(['calendar', 'startAt', 'endAt'])
@Check('end_at > start_at')
@Check(
  'CHK_availability_overrides_time_kind_shape',
  `("time_kind" = 'timed' AND "start_at" IS NOT NULL AND "end_at" IS NOT NULL AND "start_date" IS NULL AND "end_date" IS NULL) OR ("time_kind" = 'all_day' AND "start_at" IS NULL AND "end_at" IS NULL AND "start_date" IS NOT NULL AND "end_date" IS NOT NULL AND "end_date" > "start_date")`,
)
export class AvailabilityOverride {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_id' })
  calendar: Calendar;

  @Column({
    name: 'time_kind',
    type: 'enum',
    enum: AvailabilityOverrideTimeKind,
    default: AvailabilityOverrideTimeKind.TIMED,
  })
  timeKind: AvailabilityOverrideTimeKind;

  @Column({ name: 'start_at', type: 'timestamp without time zone', nullable: true })
  startAt: string | null;

  @Column({ name: 'end_at', type: 'timestamp without time zone', nullable: true })
  endAt: string | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate: string | null;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate: string | null;

  @Column({ name: 'is_available', type: 'boolean', default: false })
  isAvailable: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
