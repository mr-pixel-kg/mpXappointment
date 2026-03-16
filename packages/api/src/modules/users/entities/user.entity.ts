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
import { Theme } from '../enums/theme.enum';
import type { Session } from '../../sessions/entities/session.entity';

@Entity('users')
@Index(['email'], { unique: true, where: '"deletedAt" IS NULL' })
@Index(['username'], { unique: true, where: '"deletedAt" IS NULL' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 50 })
  username: string;

  @Column({ type: 'varchar', length: 255 })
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

  @Column({ type: 'varchar', length: 10, default: 'en' })
  language: string;

  @Column({ type: 'enum', enum: Theme, default: Theme.SYSTEM })
  theme: Theme;

  @Column({ type: 'boolean', default: false })
  twoFactorEnabled: boolean;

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
