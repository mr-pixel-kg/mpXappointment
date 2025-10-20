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

@Entity('appointment_cancellation_tokens')
@Index(['token'], { unique: true })
export class AppointmentCancellationToken {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'token', unique: true, select: false })
  token: string;

  @OneToOne(() => Appointment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;

  @Column({ name: 'is_cancelled', default: false })
  isCancelled: boolean;

  @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
  cancelledAt?: Date;

  @Column({ name: 'cancellation_reason', type: 'text', nullable: true })
  cancellationReason?: string;

  @Column({ name: 'cancelled_ip', nullable: true })
  cancelledIp?: string;

  @Column({ name: 'cancelled_by_user', default: true })
  cancelledByUser: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @BeforeInsert()
  generateToken() {
    if (!this.token) {
      this.token = randomBytes(32).toString('hex');
    }
  }

  get canBeCancelled(): boolean {
    return !this.isCancelled;
  }
}
