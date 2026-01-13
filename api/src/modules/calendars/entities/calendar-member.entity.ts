import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { User } from '../../users/entities/user.entity';
import { Calendar } from './calendar.entity';

@Entity('calendar_members')
@Index(['calendar', 'user'], { unique: true, where: '"deletedAt" IS NULL' })
@Index(['user'])
@Index(['calendar', 'role'])
export class CalendarMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, (calendar) => calendar.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: CalendarRole, default: CalendarRole.VIEWER })
  role: CalendarRole;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt?: Date;
}
