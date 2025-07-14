import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
    Notification,
    NotificationPriority,
    NotificationType,
} from '@/modules/notifications/entities/notification.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { User } from '@/modules/users/entities/user.entity';
import { faker } from '@faker-js/faker';
import { Organization } from '@/modules/organizations/entities/organization.entity';

@Injectable()
export class NotificationSeeder {
    constructor(private readonly dataSource: DataSource) {}

    async run(): Promise<void> {
        const userRepo = this.dataSource.getRepository(User);
        const membershipRepo = this.dataSource.getRepository(Membership);
        const organizationRepo = this.dataSource.getRepository(Organization);
        const notificationRepo = this.dataSource.getRepository(Notification);

        const users = await userRepo.find();
        const memberships = await membershipRepo.find();
        const organizations = await organizationRepo.find();

        const notifications: Notification[] = [];

        const getRandomOrganizationId = () => {
            if (organizations.length === 0) return null;
            return faker.helpers.arrayElement(organizations).id;
        };

        for (const user of users) {
            const count = faker.number.int({ min: 30, max: 60 });
            for (let i = 0; i < count; i++) {
                const type = faker.helpers.enumValue(NotificationType);

                const payload =
                    type === NotificationType.INVITE
                        ? { organizationId: getRandomOrganizationId() }
                        : { info: faker.lorem.word() };

                notifications.push(
                    notificationRepo.create({
                        title: faker.lorem.words(5),
                        message: faker.lorem.sentences(2),
                        type,
                        priority: faker.helpers.enumValue(NotificationPriority),
                        payload,
                        user,
                        actionUrl: faker.internet.url(),
                    }),
                );
            }
        }

        for (const membership of memberships) {
            const count = faker.number.int({ min: 30, max: 60 });
            for (let i = 0; i < count; i++) {
                const type = faker.helpers.enumValue(NotificationType);

                const payload =
                    type === NotificationType.INVITE
                        ? { organizationId: getRandomOrganizationId() }
                        : { info: faker.word.noun() };

                notifications.push(
                    notificationRepo.create({
                        title: faker.company.catchPhrase(),
                        message: faker.lorem.sentence(),
                        type,
                        priority: faker.helpers.enumValue(NotificationPriority),
                        payload,
                        membership,
                        actionUrl: faker.internet.url(),
                        expiresAt: faker.date.future(),
                    }),
                );
            }
        }

        await notificationRepo.save(notifications);
        console.log(`Seeded ${notifications.length} notifications.`);
    }
}
