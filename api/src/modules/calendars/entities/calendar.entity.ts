import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  OneToOne, BeforeInsert, BeforeUpdate,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Exclude } from 'class-transformer';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { CalendarIcon } from '@/modules/calendars/entities/calendar-icon.entity';
import slugify from "slugify";
import {FormStepDto} from "@/modules/calendars/dto/update-form-steps";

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

  @Column('int', { array: true, nullable: true })
  durations: number[];

  @Column({ length: 255, unique: true })
  slug: string;

  @Column({ unique: false, nullable: true })
  description: string;

  @Column({ default: false })
  isPublic: boolean;

  @Column({ default: false })
  isActive: boolean;

  @OneToOne(() => CalendarIcon, (icon) => icon.calendar, {
    cascade: true,
    onDelete: 'SET NULL',
    nullable: true,
    eager: true,
  })
  @JoinColumn()
  icon?: CalendarIcon;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn()
  @Exclude()
  organization: Organization;

  @Column('jsonb', { nullable: true })
  formSteps?: FormStepDto[];

  @OneToMany(() => Appointment, (appointment) => appointment.calendar)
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

  @BeforeInsert()
  @BeforeUpdate()
  generateSlug() {
    if (!this.slug && this.name) {
      this.slug = slugify(this.name, { lower: true, strict: true });
    }
  }
}
