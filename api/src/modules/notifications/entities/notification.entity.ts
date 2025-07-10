import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { Membership } from '@/modules/memberships/entities/membership.entity';

export enum NotificationType {
    GENERAL = 'general',
    INVITE = 'invite',
    ALERT = 'alert',
    SYSTEM = 'system',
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

    @Column('jsonb', { nullable: true })
    payload?: Record<string, any>;

    @Column({ default: false })
    read: boolean;

    @ManyToOne(() => Membership, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'membershipId' })
    @Index()
    membership: Membership;

    @Column('uuid')
    membershipId: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
