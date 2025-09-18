import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { Exclude } from 'class-transformer';

@Entity('time_segments')
export class TimeSegment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, (calendar) => calendar.timeSegments, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn({ name: 'calendar_id' })
  @Exclude()
  calendar: Calendar;

  @Column({ type: 'text', name: 'rrule' })
  rrule: string;

  @Column({ type: 'time', name: 'start_time' })
  startTime: string;

  @Column({ type: 'time', name: 'end_time' })
  endTime: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
