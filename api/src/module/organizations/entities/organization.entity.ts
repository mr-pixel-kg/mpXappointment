import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  UpdateDateColumn,
  CreateDateColumn,
} from 'typeorm';
import { UserOrganization } from '@/module/members/entities/user-organization.entity';
import { Calendar } from '@/module/calendars/entities/calendar.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  createdBy: string;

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
    onDelete: 'CASCADE',
  })
  members: UserOrganization[];

  isMember(userId: string): boolean {
    return (
      this.members?.some(
        (userOrg) => userOrg.user.id === userId && userOrg.isActive,
      ) ?? false
    );
  }

  isAdmin(userId: string): boolean {
    return this.members.some(
      (userOrg) =>
        userOrg.user.id === userId &&
        userOrg.isActive &&
        userOrg.role === 'admin',
    );
  }

  canCreateCalendar(): boolean {
    return (this.calendars?.length || 0) < this.calendarLimit;
  }

  isOwner(userId: string): boolean {
    return this.members.some(
      (userOrg) =>
        userOrg.user.id === userId && userOrg.organization.createdBy === userId,
    );
  }
}
