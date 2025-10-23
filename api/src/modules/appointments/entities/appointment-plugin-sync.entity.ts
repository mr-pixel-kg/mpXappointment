import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';
import { Appointment } from './appointment.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';

@Entity('appointment_plugin_syncs')
@Index(['appointmentId', 'pluginName'])
@Unique(['appointmentId', 'pluginName', 'organizationId'])
export class AppointmentPluginSync {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'appointment_id' })
  appointmentId: string;

  @Column({ name: 'organization_id' })
  organizationId: string;

  @Column({ name: 'plugin_name' })
  pluginName: string;

  @Column({ name: 'external_id' })
  externalId: string;

  @Column({ name: 'calendar_id', nullable: true })
  calendarId?: string;

  @Column({ name: 'last_synced_at', type: 'timestamp' })
  lastSyncedAt: Date;

  @Column({ name: 'sync_status', default: 'synced' })
  syncStatus: 'synced' | 'failed' | 'pending';

  @Column({ name: 'metadata', type: 'jsonb', nullable: true })
  metadata?: Record<string, any>;

  @ManyToOne(() => Appointment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'appointment_id' })
  appointment: Appointment;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => Calendar, { nullable: true })
  @JoinColumn({ name: 'calendar_id' })
  calendar?: Calendar;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
