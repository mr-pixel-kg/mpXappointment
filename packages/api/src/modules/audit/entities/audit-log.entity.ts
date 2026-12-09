import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { User } from '../../users/entities/user.entity';
import { ActorType, AuditStatus } from '../constants/audit.constants';

@Entity('audit_logs')
@Index(['actor', 'createdAt'])
@Index(['resourceType', 'resourceId'])
@Index(['correlationId'])
@Index(['eventType'])
@Index(['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(
    () => User,
    (user) => user.auditLogs,
    {
      onDelete: 'SET NULL',
      nullable: true,
    },
  )
  @JoinColumn({ name: 'actorId' })
  actor?: User;

  @Index()
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'impersonatorId' })
  impersonator?: User | null;

  @Column({
    type: 'enum',
    enum: ActorType,
    enumName: 'actor_type_enum',
  })
  actorType: ActorType;

  @Column({ type: 'varchar', length: 100 })
  eventType: string;

  @Column({ type: 'varchar', length: 50 })
  resourceType: string;

  @Column({ type: 'varchar', length: 255 })
  resourceId: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  resourceName?: string;

  @Column({ type: 'jsonb', nullable: true })
  changes?: Record<string, { old: unknown; new: unknown }>;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @Column({ type: 'uuid' })
  correlationId: string;

  @Column({ type: 'uuid', nullable: true })
  requestId?: string;

  @Column({ type: 'inet', nullable: true })
  ipAddress?: string;

  @Column({ type: 'text', nullable: true })
  userAgent?: string;

  @Column({
    type: 'enum',
    enum: AuditStatus,
    enumName: 'audit_status_enum',
    default: AuditStatus.SUCCESS,
  })
  status: AuditStatus;

  @Column({ type: 'text', nullable: true })
  errorMessage?: string;

  @Column({ type: 'int', nullable: true })
  durationMs?: number;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt?: Date;
}
