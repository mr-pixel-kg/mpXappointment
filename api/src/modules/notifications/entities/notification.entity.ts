import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
    Check,
} from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';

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

    @Column()
    title: string;

    @Column('text')
    message: string;

    @Column({
        type: 'enum',
        enum: NotificationType,
        default: NotificationType.GENERAL,
    })
    type: NotificationType;

    @Column({
        type: 'enum',
        enum: NotificationPriority,
        default: NotificationPriority.NORMAL,
    })
    priority: NotificationPriority;

    @Column('jsonb', { nullable: true })
    payload?: Record<string, any>;

    @Column({ nullable: true })
    readAt?: Date;

    @Column('text', { nullable: true })
    actionUrl?: string;

    @Column({ nullable: true })
    expiresAt?: Date;


    @ManyToOne(() => Membership, { onDelete: 'CASCADE', nullable: true })
    @JoinColumn()
    @Index()
    membership?: Membership;

    @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
    @JoinColumn()
    @Index()
    user?: User;


    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}