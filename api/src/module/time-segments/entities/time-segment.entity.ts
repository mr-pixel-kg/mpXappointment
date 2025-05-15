import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { rrulestr } from 'rrule';
import { BadRequestException } from '@nestjs/common';

@Entity('time_segments')
@Unique(['calendar', 'startDateTime', 'endDateTime', 'recurrence'])
@Index(['calendar', 'startDateTime', 'endDateTime'])
export class TimeSegment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, (calendar) => calendar.timeSegments, {
    onDelete: 'CASCADE',
  })
  calendar: Calendar;

  @Column({ type: 'timestamp' })
  startDateTime: Date;

  @Column({ type: 'timestamp' })
  endDateTime: Date;

  @Column({ type: 'text', nullable: true })
  recurrence: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
