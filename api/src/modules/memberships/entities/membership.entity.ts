import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  Column,
  Unique,
  Index,
  JoinColumn,
} from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { MembershipStatus } from '@/modules/memberships/enums/membership-status.enum';

@Entity('memberships')
@Unique(['organizationId', 'user'])
@Index(['organization_id', 'status'])
export class Membership {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Organization, (organization) => organization.memberships, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  @Index()
  organization: Organization;

  @Column({
    name: 'role',
    type: 'enum',
    enum: MembershipRole,
    default: MembershipRole.MEMBER,
  })
  role: MembershipRole;

  @Column({
    name: 'status',
    type: 'enum',
    enum: MembershipStatus,
    default: MembershipStatus.PENDING,
  })
  status: MembershipStatus;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'invited_by' })
  invitedBy: User | null;

  @CreateDateColumn({name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'accepted_at', type: 'timestamp', nullable: true })
  acceptedAt: Date | null;

  get isActive(): boolean {
    return this.status === MembershipStatus.ACTIVE;
  }

  get isPending(): boolean {
    return this.status === MembershipStatus.PENDING;
  }
}
