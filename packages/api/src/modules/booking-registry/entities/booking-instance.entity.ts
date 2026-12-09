import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { Organization } from '../../organizations/entities/organization.entity';
import {
  BookingInstanceStatus,
  type BookingInstanceHealthCheck,
} from '../constants/booking-registry.constants';

@Entity('booking_instances')
@Index(['instanceId'], { unique: true })
@Index(['status'])
export class BookingInstance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', unique: true })
  instanceId: string;

  @ManyToOne(
    () => Organization,
    (org) => org.bookingInstances,
    {
      nullable: true,
      onDelete: 'SET NULL',
    },
  )
  @JoinColumn({ name: 'organizationId' })
  organization: Organization | null;

  @Column({ type: 'uuid', nullable: true })
  deploymentId: string | null;

  @Column({ type: 'varchar', length: 50, default: '0.0.0' })
  instanceVersion: string;

  @Column({ type: 'varchar', length: 50, default: '0.0.0' })
  bookingModuleVersion: string;

  @Column({ type: 'varchar', length: 500 })
  baseUrl: string;

  @Column({
    type: 'enum',
    enum: BookingInstanceStatus,
    enumName: 'booking_instance_status_enum',
    default: BookingInstanceStatus.HEALTHY,
  })
  status: BookingInstanceStatus;

  @Column({ type: 'timestamptz' })
  lastHeartbeat: Date;

  @Column({ type: 'timestamptz' })
  registeredAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @Column({ type: 'jsonb', nullable: true })
  healthChecks: Record<string, BookingInstanceHealthCheck> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
