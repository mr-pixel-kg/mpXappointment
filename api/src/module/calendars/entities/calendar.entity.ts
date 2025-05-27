import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { Membership } from '@/module/members/entities/membership.entity';
import { TimeSegment } from '@/module/time-segments/entities/time-segment.entity';
import { Appointment } from '@/module/appointments/entities/appointment.entity';
import { CalendarPfp } from '@/module/calendars/entities/calendar-pfp.entity';
import { CalendarAccess } from '@/module/calendars/entities/calendar-access.entity';

@Entity('calendars')
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ default: false })
  isActive: boolean;

  @OneToOne(() => CalendarPfp, (pfp) => pfp.calendar, {
    cascade: true,
    eager: true,
  })
  pfp: CalendarPfp;

  @Column({ default: true })
  isPublic: boolean;

  @Column('simple-array', { nullable: true })
  tags: string[];

  @ManyToOne(() => Organization, (organization) => organization.calendars, {
    onDelete: 'CASCADE',
    eager: true,
  })
  organization: Organization;

  @ManyToOne(() => Membership, (membership) => membership.user, {
    nullable: false,
    onDelete: 'SET NULL',
  })
  createdBy: Membership;

  @OneToMany(() => CalendarAccess, (access) => access.calendar, {
    cascade: true,
    eager: true,
  })
  accessList: CalendarAccess[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // minuten
  @Column({ default: 0 })
  bufferTime: number;

  // Arbeitszeit, pausen, urlaub etc
  @OneToMany(() => TimeSegment, (timeSegment) => timeSegment.calendar, {
    cascade: true,
  })
  timeSegments: TimeSegment[];

  @OneToMany(() => Appointment, (appointment) => appointment.calendar, {
    cascade: true,
  })
  appointments: Appointment[];
}
