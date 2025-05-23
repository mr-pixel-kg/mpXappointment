import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  UpdateDateColumn,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { Membership } from '@/module/members/entities/membership.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { User } from '@/module/users/entities/user.entity';
import { OrganizationPfp } from '@/module/organizations/entities/organization-pfp.entity';
import { IsUrl } from 'class-validator';

export enum PlanType {
  FREE = 'Free',
}

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column('text', { nullable: true })
  description?: string;

  @Column({ nullable: true })
  @IsUrl()
  website?: string;

  @Column({
    type: 'enum',
    enum: PlanType,
    default: PlanType.FREE,
  })
  plan: PlanType;

  @Column({ default: '#C7D400' })
  color: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ default: 1 })
  calendarLimit: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Calendar, (calendar) => calendar.organization, {
    cascade: true,
  })
  calendars: Calendar[];

  @OneToMany(() => Membership, (membership) => membership.organization, {
    cascade: true,
  })
  members: Membership[];

  @OneToOne(() => OrganizationPfp, (pfp) => pfp.organization, {
    cascade: true,
    eager: true,
  })
  pfp: OrganizationPfp;

  canCreateCalendar(): boolean {
    return (this.calendars?.length || 0) < this.calendarLimit;
  }

  isOwner(userId: string): boolean {
    return this.createdBy.id === userId;
  }
}
