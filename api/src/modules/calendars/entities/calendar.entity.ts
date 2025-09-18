import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  OneToOne,
  BeforeInsert,
  BeforeUpdate,
  Index,
} from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Form } from '@/modules/forms/entities/form.entity';
import { Exclude } from 'class-transformer';
import { Contributor } from '@/modules/calendars/entities/contributor.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { Appointment } from '@/modules/appointments/entities/appointment.entity';
import { CalendarIcon } from '@/modules/calendars/entities/calendar-icon.entity';
import slugify from 'slugify';

@Entity('calendars')
@Index(['slug'], { unique: true })
@Index(['isPublic'])
@Index(['isActive'])
@Index(['organization_id'])
@Index(['form_id'])
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToMany(() => TimeSegment, (timeSegment) => timeSegment.calendar, {
    cascade: true,
  })
  timeSegments: TimeSegment[];

  @Column({ name: 'name', length: 255, unique: false })
  name: string;

  @Column({ name: 'slug', length: 255, unique: true })
  slug: string;

  @Column({ name: 'description', unique: false, nullable: true })
  description: string;

  @Column({ name: 'is_public', default: false })
  isPublic: boolean;

  @Column({ name: 'is_active', default: false })
  isActive: boolean;

  @Column({ name: 'confirmation_required', default: false })
  confirmationRequired: boolean;

  @OneToOne(() => CalendarIcon, (icon) => icon.calendar, {
    cascade: true,
    onDelete: 'SET NULL',
    nullable: true,
    eager: true,
  })
  @JoinColumn({name: 'icon_id'})
  icon?: CalendarIcon;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({name: 'organization_id'})
  @Exclude()
  organization: Organization;

  @ManyToOne(() => Form, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({name: 'form_id'})
  form?: Form | null;

  @OneToMany(() => Appointment, (appointment) => appointment.calendar)
  appointments: Appointment[];

  @OneToMany(() => Contributor, (contributor) => contributor.calendar, {
    cascade: true,
  })
  contributors: Contributor[];

  @Column('text', { array: true, nullable: true, name: 'tags' })
  tags?: string[];

  @CreateDateColumn({name: 'created_at'})
  createdAt: Date;

  @UpdateDateColumn({name: 'updated_at'})
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  generateSlug() {
    if (!this.slug && this.name) {
      this.slug = slugify(this.name, { lower: true, strict: true });
    }
  }
}
