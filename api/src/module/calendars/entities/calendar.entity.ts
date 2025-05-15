import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Organization } from '@/module/organizations/entities/organization.entity';
import { UserOrganization } from '@/module/organizations/entities/user-organization.entity';

@Entity('calendars')
export class Calendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => Organization, (organization) => organization.calendars, {
    onDelete: 'CASCADE',
  })
  organization: Organization;

  @ManyToOne(() => UserOrganization, (userOrg) => userOrg.user, {
    nullable: false,
  })
  createdBy: UserOrganization;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
