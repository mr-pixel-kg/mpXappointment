import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import type { PluginEventType } from '../../plugins/constants/plugin.constants';
import type { EventActor } from '../../plugins/infrastructure/interfaces/event-handler.interface';
import type { AppointmentStatus } from '../enums/appointment-status.enum';
import { Appointment } from './appointment.entity';

export enum AppointmentOutboxStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface AppointmentOutboxPayload {
  actor: EventActor;
  appointmentStatus: AppointmentStatus;
  reason?: string;
  cancelledBy?: 'attendee' | 'admin';
  notify: boolean;
}

@Entity('appointment_outbox')
@Index(['status', 'createdAt'])
@Index(['appointmentId', 'createdAt'])
export class AppointmentOutbox {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  appointmentId: string;

  @ManyToOne(() => Appointment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointmentId' })
  appointment?: Appointment;

  @Column({ type: 'varchar', length: 64 })
  eventType: PluginEventType;

  @Column({ type: 'jsonb' })
  payload: AppointmentOutboxPayload;

  @Column({ type: 'varchar', length: 16, default: AppointmentOutboxStatus.PENDING })
  status: AppointmentOutboxStatus;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  completedHandlers: string[];

  @Column({ type: 'int', default: 0 })
  attempts: number;

  @Column({ type: 'text', nullable: true })
  lastError: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  notifiedAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;
}
