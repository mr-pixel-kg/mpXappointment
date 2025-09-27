import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  BeforeInsert,
} from 'typeorm';
import { Membership } from './membership.entity';
import { randomUUID } from 'crypto';

@Entity('invite_tokens')
export class InviteToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'email' })
  email: string;

  @Column({ name: 'token', unique: true })
  token: string;

  @OneToOne(() => Membership, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'membership_id' })
  membership: Membership;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  generateToken() {
    this.token = randomUUID();
  }

  get isExpired(): boolean {
    const expirationTime = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - this.createdAt.getTime() > expirationTime;
  }
}
