import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { BookingSource } from '@/modules/appointments/dto/booking-meta.dto';

export enum AppointmentStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
}

@Entity('appointments')
export class Appointment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('timestamp')
  start: Date;

  @Column('timestamp')
  end: Date;

  @ManyToOne(() => Calendar, (calendar) => calendar.appointments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  calendar: Calendar;

  @Column({
    type: 'enum',
    enum: AppointmentStatus,
    default: AppointmentStatus.CONFIRMED,
  })
  status: AppointmentStatus;

  @Column({ type: 'varchar', nullable: true })
  confirmationToken?: string;

  @Column({ type: 'timestamp', nullable: true })
  confirmationExpiresAt?: Date;

  @Column({ type: 'varchar', nullable: true })
  ip?: string;

  @Column({ type: 'varchar', nullable: true })
  deviceType?: string;

  @Column({ type: 'varchar', nullable: true })
  userAgent?: string;

  @Column({
    type: 'enum',
    enum: BookingSource,
    nullable: true,
  })
  source?: BookingSource;

  @Column({ type: 'varchar', nullable: true })
  ulmCode?: string;

  @Column({ type: 'jsonb', nullable: true })
  formStepsData?: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
