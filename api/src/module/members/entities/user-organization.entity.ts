import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@/module/users/entities/user.entity';
import { Organization } from '@/module/organizations/entities/organization.entity';

@Entity('users_organizations')
export class UserOrganization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.organizations, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  user: User;

  @ManyToOne(() => Organization, (organization) => organization.members, {
    onDelete: 'CASCADE',
    eager: false,
  })
  @JoinColumn()
  organization: Organization;

  @Column()
  role: 'admin' | 'member';

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  joinedAt: Date | null;
}
