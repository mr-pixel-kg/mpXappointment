import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { GroupBookingLink } from './group-booking-link.entity';

@Entity('group_booking_link_participants')
@Index(['link', 'calendar'], { unique: true })
@Index(['calendar'])
export class GroupBookingLinkParticipant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => GroupBookingLink,
    (link) => link.participants,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'linkId' })
  link: GroupBookingLink;

  @ManyToOne(() => Calendar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'calendarId' })
  calendar: Calendar;

  @Column({ type: 'int', default: 0 })
  position: number;
}
