import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginate, Paginated, PaginateQuery } from 'nestjs-paginate';

import { Notification, NotificationPriority, NotificationType } from './entities/notification.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';

import { CreateNotificationDto } from './dto/create-notification.dto';

@Injectable()
export class NotificationsService {
    constructor(
        @InjectRepository(Notification)
        private readonly notificationRepo: Repository<Notification>,
    ) {}

    async findNotifications(
        query: PaginateQuery,
        recipient: User | Membership,
        filters: { unreadOnly?: boolean; type?: NotificationType; priority?: NotificationPriority },
    ): Promise<Paginated<Notification>> {
        const qb = this.notificationRepo.createQueryBuilder('notification');
        if (recipient instanceof User) {
            qb.where('notification.user.id = :id', { id: recipient.id });
        } else {
            qb.where('notification.membership.id = :id', { id: recipient.id });
        }

        if (filters.unreadOnly) qb.andWhere('notification.readAt IS NULL');
        if (filters.type) qb.andWhere('notification.type = :type', { type: filters.type });
        if (filters.priority) qb.andWhere('notification.priority = :priority', { priority: filters.priority });

        qb.orderBy('notification.createdAt', 'DESC');

        return paginate(query, qb, {
            sortableColumns: ['createdAt', 'type', 'priority', 'readAt'],
            defaultSortBy: [['createdAt', 'DESC']],
            searchableColumns: ['type', 'priority'],
        });
    }

    async createNotification(
        dto: CreateNotificationDto | CreateNotificationDto,
        recipient: User | Membership,
    ): Promise<Notification> {
        const notification = this.notificationRepo.create({
            ...dto,
            user: recipient instanceof User ? recipient : undefined,
            membership: recipient instanceof Membership ? recipient : undefined,
        });
        return this.notificationRepo.save(notification);
    }

    async markAsRead(id: string, recipient: User | Membership): Promise<Notification> {
        const notification = await this.notificationRepo.findOne({
            where: { id },
            relations: ['user', 'membership'],
        });
        if (!notification) throw new NotFoundException('Notification not found');
        if (!this.isRecipient(notification, recipient)) throw new ForbiddenException('Not allowed to mark this notification');

        if (!notification.readAt) {
            notification.readAt = new Date();
            await this.notificationRepo.save(notification);
        }
        return notification;
    }

    async markAllAsRead(recipient: User | Membership): Promise<{ affected: number }> {
        const qb = this.notificationRepo.createQueryBuilder()
            .update(Notification)
            .set({ readAt: () => 'NOW()' })
            .where('readAt IS NULL');

        if (recipient instanceof User) {
            qb.andWhere('userId = :id', { id: recipient.id });
        } else {
            qb.andWhere('membershipId = :id', { id: recipient.id });
        }

        const result = await qb.execute();
        return { affected: result.affected || 0 };
    }

    async delete(id: string, recipient: User | Membership): Promise<void> {
        const notification = await this.notificationRepo.findOne({
            where: { id },
            relations: ['user', 'membership'],
        });
        if (!notification) throw new NotFoundException('Notification not found');
        if (!this.isRecipient(notification, recipient)) throw new ForbiddenException('Not allowed to delete this notification');

        await this.notificationRepo.remove(notification);
    }

    private isRecipient(notification: Notification, recipient: User | Membership): boolean {
        if (recipient instanceof User) return notification.user?.id === recipient.id;
        return notification.membership?.id === recipient.id;
    }
}
