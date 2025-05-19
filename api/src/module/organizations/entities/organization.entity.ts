import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  UpdateDateColumn,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { UserOrganization } from '@/module/members/entities/user-organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';
import { User } from '@/module/users/entities/user.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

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

  @OneToMany(() => UserOrganization, (userOrg) => userOrg.organization, {
    cascade: true,
  })
  members: UserOrganization[];

  canCreateCalendar(): boolean {
    return (this.calendars?.length || 0) < this.calendarLimit;
  }

  isOwner(userId: string): boolean {
    return this.createdBy.id === userId;
  }
}
