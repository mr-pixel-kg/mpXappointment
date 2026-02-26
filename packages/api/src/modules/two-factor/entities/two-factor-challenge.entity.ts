import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { TwoFactorMethod } from '../enums/two-factor-method.enum';

@Entity('two_factor_challenges')
@Index(['token'])
@Index(['user'])
export class TwoFactorChallenge {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'varchar', length: 64 })
  token: string;

  @Column({ type: 'enum', enum: TwoFactorMethod })
  method: TwoFactorMethod;

  @Exclude()
  @Column({ type: 'varchar', length: 60, nullable: true, select: false })
  emailOtpHash?: string;

  @Column({ type: 'timestamptz', nullable: true })
  emailOtpExpiresAt?: Date;

  @Column({ type: 'int', default: 0 })
  failedAttempts: number;

  @Column({ type: 'boolean', default: false })
  rememberDevice: boolean;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
