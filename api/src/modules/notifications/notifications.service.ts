import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { Repository } from 'typeorm';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import {paginate, Paginated, PaginateQuery} from "nestjs-paginate";
import {Membership} from "@/modules/memberships/entities/membership.entity";

@Injectable()
export class NotificationsService {
    constructor(
        @InjectRepository(Notification)
        private readonly notificationRepo: Repository<Notification>,
    ) {}

    async findAll(
        query: PaginateQuery,
        organization: Organization,
        membership: Membership,
        readFilter?: boolean,
    ): Promise<Paginated<Notification>> {
        const qb = this.notificationRepo
            .createQueryBuilder('notification')
            .innerJoin('notification.membership', 'membership')
            .where('membership.organizationId = :orgId', { orgId: organization.id })
            .andWhere('notification.membershipId = :membershipId', { membershipId: membership.id });

        if (readFilter === true) {
            qb.andWhere('notification.read = :read', { read: false });
        }

        return paginate(query, qb, {
            sortableColumns: ['createdAt', 'title', 'read'],
            searchableColumns: ['title', 'message'],
            defaultSortBy: [['createdAt', 'DESC']],
        });
    }


    async create(data: {
        title: string;
        message: string;
        membershipId: string;
    }): Promise<Notification> {
        const notification = this.notificationRepo.create(data);
        return this.notificationRepo.save(notification);
    }

    async update(id: string, updates: Partial<Notification>): Promise<Notification> {
        const notification = await this.notificationRepo.findOne({ where: { id } });
        if (!notification) throw new NotFoundException('Notification not found');
        Object.assign(notification, updates);
        return this.notificationRepo.save(notification);
    }

    async markAsRead(id: string, membership: Membership): Promise<Notification> {
        const notification = await this.notificationRepo.findOne({
            where: {
                id,
                membership: { id: membership.id },
            },
            relations: {
                membership: true
            }
        });

        if (!notification) throw new NotFoundException('Notification not found');

        notification.read = true;
        return this.notificationRepo.save(notification);
    }

    async delete(id: string): Promise<void> {
        const result = await this.notificationRepo.delete(id);
        if (result.affected === 0) {
            throw new NotFoundException('Notification not found');
        }
    }
}
