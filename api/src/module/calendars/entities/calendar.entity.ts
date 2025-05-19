import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { UserOrganization } from '@/module/members/entities/user-organization.entity';
import { TimeSegment } from '@/module/time-segments/entities/time-segment.entity';
import { Appointment } from '@/module/appointments/entities/appointment.entity';

@Entity('calendars')
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ default: true })
  isPublic: boolean;

  @ManyToOne(() => Organization, (organization) => organization.calendars, {
    onDelete: 'CASCADE',
  })
  organization: Organization;

  @ManyToOne(() => UserOrganization, (userOrg) => userOrg.user, {
    nullable: false,
    onDelete: 'SET NULL',
  })
  createdBy: UserOrganization;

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
