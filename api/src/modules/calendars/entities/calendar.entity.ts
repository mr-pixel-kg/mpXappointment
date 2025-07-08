import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Exclude } from 'class-transformer';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import {TimeSegment} from "@/modules/time-segments/entities/time-segment.entity";
import {Appointment} from "@/modules/appointments/entities/appointment.entity";

@Entity('calendars')
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToMany(() => TimeSegment, (timeSegment) => timeSegment.calendar, {
    cascade: true,
  })
  timeSegments: TimeSegment[];

  @Column('int', { array: true, nullable: true })
  allowedSlotSizes?: number[];

  @Column({ length: 255, unique: false })
  name: string;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn()
  @Exclude()
  organization: Organization;

  @OneToMany(() => Appointment, appointment => appointment.calendar)
  appointments: Appointment[];

  @OneToMany(() => Contributor, (contributor) => contributor.calendar, {
    cascade: true,
  })
  contributors: Contributor[];

  @Column('text', { array: true, nullable: true })
  tags?: string[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
