import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
  Index,
} from 'typeorm';
import { User } from './user.entity';
import { randomBytes } from 'crypto';

@Entity('password_reset_tokens')
@Index(['token'], { unique: true })
@Index(['expiresAt'])
export class PasswordResetToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'token', unique: true, select: false })
  token: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'is_used', default: false })
  isUsed: boolean;

  @Column({ name: 'used_at', type: 'timestamp', nullable: true })
  usedAt?: Date;

  @Column({ name: 'ip_address', nullable: true })
  ipAddress?: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent?: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  generateToken() {
    if (!this.token) {
      this.token = randomBytes(32).toString('hex');
    }
    if (!this.expiresAt) {
      this.expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    }
  }

  get isExpired(): boolean {
    return Date.now() > this.expiresAt.getTime();
  }

  get isValid(): boolean {
    return !this.isUsed && !this.isExpired;
  }
}
