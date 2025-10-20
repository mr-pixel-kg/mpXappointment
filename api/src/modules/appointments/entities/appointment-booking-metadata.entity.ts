import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Appointment } from './appointment.entity';
import { BookingSource } from '@/modules/appointments/dto/booking-meta.dto';

@Entity('appointment_booking_metadata')
@Index(['source'])
@Index(['createdAt'])
export class AppointmentBookingMetadata {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Appointment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;

  @Column({ name: 'ip_address', nullable: true })
  ipAddress?: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent?: string;

  @Column({ name: 'device_type', nullable: true })
  deviceType?: string;

  @Column({ name: 'browser', nullable: true })
  browser?: string;

  @Column({ name: 'os', nullable: true })
  os?: string;

  @Column({
    name: 'source',
    type: 'enum',
    enum: BookingSource,
    nullable: true,
  })
  source?: BookingSource;

  @Column({ name: 'referrer', type: 'text', nullable: true })
  referrer?: string;

  @Column({ name: 'utm_source', nullable: true })
  utmSource?: string;

  @Column({ name: 'utm_medium', nullable: true })
  utmMedium?: string;

  @Column({ name: 'utm_campaign', nullable: true })
  utmCampaign?: string;

  @Column({ name: 'country', nullable: true })
  country?: string;

  @Column({ name: 'city', nullable: true })
  city?: string;

  @Column({ name: 'locale', nullable: true })
  locale?: string;

  @Column({ name: 'timezone', nullable: true })
  timezone?: string;

  @Column({ name: 'additional_data', type: 'jsonb', nullable: true })
  additionalData?: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
