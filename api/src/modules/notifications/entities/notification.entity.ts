import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  BeforeInsert,
  BeforeUpdate,
  DeleteDateColumn,
} from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { BadRequestException } from '@nestjs/common';

export enum NotificationType {
  GENERAL = 'general',
  INVITE = 'invite',
  ALERT = 'alert',
  SYSTEM = 'system',
  ORGANIZATION = 'organization',
  USER = 'user',
}

export enum NotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
}

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'title' })
  title: string;

  @Column({ type: 'text', name: 'message' })
  message: string;

  @Column({
    name: 'type',
    type: 'enum',
    enum: NotificationType,
    default: NotificationType.GENERAL,
  })
  type: NotificationType;

  @Column({
    name: 'priority',
    type: 'enum',
    enum: NotificationPriority,
    default: NotificationPriority.NORMAL,
  })
  priority: NotificationPriority;

  @Column('jsonb', { name: 'payload', nullable: true })
  payload?: Record<string, any>;

  @Column({ name: 'read_at', nullable: true })
  readAt?: Date;

  @Column('text', { name: 'action_url', nullable: true })
  actionUrl?: string;

  @Column({ name: 'expires_at', nullable: true })
  expiresAt?: Date;

  @ManyToOne(() => Membership, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'membership_id' })
  @Index()
  membership?: Membership;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'user_id' })
  @Index()
  user?: User;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;

  @BeforeInsert()
  @BeforeUpdate()
  validatePayload() {
    if (this.type === NotificationType.INVITE) {
      if (!this.payload || !this.payload.organizationId) {
        throw new BadRequestException(
          'Payload must include organizationId for invite notifications',
        );
      }
    }
  }
}
