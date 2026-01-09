import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import type { AuditLog } from '../../audit/entities/audit-log.entity';
import { Media } from '../../media/entities/media.entity';
import { Role } from '../../rbac/enums/role.enum';
import type { Session } from '../../sessions/entities/session.entity';

@Entity('users')
@Index(['email'], { unique: true })
@Index(['username'], { unique: true })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  username: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Exclude()
  @Column({ type: 'varchar', length: 255, select: false })
  password: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  firstName?: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  lastName?: string;

  @Column({ type: 'enum', enum: Role, default: Role.USER })
  role: Role;

  @OneToOne(() => Media, { nullable: true, eager: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'avatar_id' })
  avatar: Media | null;

  @Column({ type: 'timestamptz', nullable: true })
  emailVerifiedAt?: Date;

  @Exclude()
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  emailVerificationToken?: string;

  @Exclude()
  @Column({ type: 'timestamptz', nullable: true })
  emailVerificationTokenExpiresAt?: Date;

  @Exclude()
  @Column({ type: 'varchar', length: 64, nullable: true, select: false })
  passwordResetToken?: string;

  @Exclude()
  @Column({ type: 'timestamptz', nullable: true })
  passwordResetTokenExpiresAt?: Date;

  @Exclude()
  @OneToMany('Session', 'user')
  sessions: Session[];

  @Exclude()
  @OneToMany('AuditLog', 'actor')
  auditLogs: AuditLog[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @Exclude()
  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt?: Date;

  get isEmailVerified(): boolean {
    return !!this.emailVerifiedAt;
  }
}
