import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  UpdateDateColumn,
  CreateDateColumn,
} from 'typeorm';
import { UserOrganization } from './user-organization.entity';

@Entity('organizations')
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  created_by: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => UserOrganization, (userOrg) => userOrg.organization, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  members: UserOrganization[];

  isMember(userId: string): boolean {
    return (
      this.members?.some(
        (userOrg) => userOrg.user.id === userId && userOrg.is_active,
      ) ?? false
    );
  }

  isAdmin(userId: string): boolean {
    return this.members.some(
      (userOrg) =>
        userOrg.user.id === userId &&
        userOrg.is_active &&
        userOrg.role === 'admin',
    );
  }

  isOwner(userId: string): boolean {
    return this.members.some(
      (userOrg) =>
        userOrg.user.id === userId &&
        userOrg.organization.created_by === userId,
    );
  }
}
