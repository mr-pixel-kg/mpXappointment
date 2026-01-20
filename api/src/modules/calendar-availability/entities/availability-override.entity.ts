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

@Entity('availability_overrides')
@Index(['calendar', 'startAt', 'endAt'])
@Check('end_at > start_at')
export class AvailabilityOverride {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendar_id' })
  calendar: Calendar;

  @Column({ name: 'start_at', type: 'timestamp without time zone' })
  startAt: string;

  @Column({ name: 'end_at', type: 'timestamp without time zone' })
  endAt: string;

  @Column({ name: 'is_available', type: 'boolean', default: false })
  isAvailable: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  title: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
