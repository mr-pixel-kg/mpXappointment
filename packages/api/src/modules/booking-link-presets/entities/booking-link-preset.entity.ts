import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { User } from '../../users/entities/user.entity';

export interface FieldOverride {
  fieldId: string;
  isLocked: boolean;
  value?: unknown;
}

@Entity('booking_link_presets')
export class BookingLinkPreset {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(
    () => CalendarForm,
    (cf) => cf.bookingLinkPresets,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'calendarFormId' })
  calendarForm: CalendarForm;

  @Column({ type: 'varchar', length: 16, unique: true })
  token: string;

  @Column({ type: 'varchar', length: 200 })
  label: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'jsonb' })
  payload: FieldOverride[];

  @Column({ type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'int', nullable: true })
  maxUses: number | null;

  @Column({ type: 'int', default: 0 })
  useCount: number;

  @Column({ type: 'boolean', default: false })
  isRevoked: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  revokedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy: User | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  @DeleteDateColumn({ type: 'timestamptz' })
  deletedAt: Date | null;
}
