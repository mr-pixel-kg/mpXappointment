import {
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { Tag } from './tag.entity';

@Entity('calendar_tags')
@Index(['calendar', 'tag'], { unique: true })
export class CalendarTag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => Calendar,
    (calendar) => calendar.tags,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @ManyToOne(
    () => Tag,
    (tag) => tag.calendarTags,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'tagId' })
  tag: Tag;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
