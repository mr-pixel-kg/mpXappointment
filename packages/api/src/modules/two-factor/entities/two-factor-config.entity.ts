import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { TwoFactorMethod } from '../enums/two-factor-method.enum';
import type { TwoFactorBackupCode } from './two-factor-backup-code.entity';

@Entity('two_factor_configs')
@Index(['user'], { unique: true })
export class TwoFactorConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: TwoFactorMethod })
  method: TwoFactorMethod;

  @Exclude()
  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  totpEncryptedSecret?: string;

  @Exclude()
  @Column({ type: 'varchar', length: 24, nullable: true, select: false })
  totpSecretIv?: string;

  @Exclude()
  @Column({ type: 'varchar', length: 32, nullable: true, select: false })
  totpSecretTag?: string;

  @Column({ type: 'timestamptz' })
  enabledAt: Date;

  @OneToMany('TwoFactorBackupCode', 'twoFactorConfig')
  backupCodes: TwoFactorBackupCode[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
