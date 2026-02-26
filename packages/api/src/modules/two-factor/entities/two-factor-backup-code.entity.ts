import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { TwoFactorConfig } from './two-factor-config.entity';

@Entity('two_factor_backup_codes')
export class TwoFactorBackupCode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => TwoFactorConfig, 'backupCodes', { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'twoFactorConfigId' })
  twoFactorConfig: TwoFactorConfig;

  @Exclude()
  @Column({ type: 'varchar', length: 60 })
  codeHash: string;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt?: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
