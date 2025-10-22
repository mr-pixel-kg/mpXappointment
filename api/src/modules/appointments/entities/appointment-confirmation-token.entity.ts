import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  BeforeInsert,
  Index,
} from 'typeorm';
import { Appointment } from './appointment.entity';
import { randomBytes } from 'crypto';

@Entity('appointment_confirmation_tokens')
@Index(['token'], { unique: true })
@Index(['expiresAt'])
export class AppointmentConfirmationToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'token', unique: true, select: false })
  token: string;

  @OneToOne(() => Appointment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'is_confirmed', default: false })
  isConfirmed: boolean;

  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
  confirmedAt?: Date;

  @Column({ name: 'confirmed_ip', nullable: true })
  confirmedIp?: string;

  @Column({ name: 'confirmation_attempts', default: 0 })
  confirmationAttempts: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  generateToken() {
    if (!this.token) {
      this.token = randomBytes(32).toString('hex');
    }
    if (!this.expiresAt) {
      this.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    }
  }

  get isExpired(): boolean {
    return Date.now() > this.expiresAt.getTime();
  }

  get isValid(): boolean {
    return !this.isConfirmed && !this.isExpired;
  }
}
