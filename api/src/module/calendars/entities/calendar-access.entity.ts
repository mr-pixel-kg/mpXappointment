import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { Membership } from '@/module/members/entities/membership.entity';

export enum CalendarAccessLevel {
  READ = 'read',
  WRITE = 'write',
}

@Entity('calendar_access')
export class CalendarAccess {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Calendar, (calendar) => calendar.accessList, {
    onDelete: 'CASCADE',
  })
  calendar: Calendar;

  @ManyToOne(() => Membership, {
    onDelete: 'CASCADE',
    nullable: false,
    eager: true,
  })
  member: Membership;

  @Column({
    type: 'enum',
    enum: CalendarAccessLevel,
    default: CalendarAccessLevel.READ,
  })
  accessLevel: CalendarAccessLevel;

  @CreateDateColumn()
  createdAt: Date;
}
