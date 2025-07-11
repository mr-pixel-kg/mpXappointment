import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Notification, NotificationType, NotificationPriority } from '@/modules/notifications/entities/notification.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';
import {MembershipRole} from "../../src/modules/memberships/enums/membership-role.enum";

describe('NotificationsController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    let jwtToken: string;
    let adminJwtToken: string;
    let user: User;
    let adminUser: User;
    let membership: Membership;
    let membershipNotification: Notification;
    let userNotification: Notification;
    let organizationId: string;

    const testUser = {
        email: 'user1@notifications-e2e.de',
        password: 'Password123',
        firstName: 'NotifyTest',
        lastName: 'User',
    };

    const testAdminUser = {
        email: 'admin@notifications-e2e.de',
        password: 'AdminPassword123',
        firstName: 'Admin',
        lastName: 'User',
    };

    const testOrganization = {
        name: 'NotificationsTestOrganization',
        description: 'NOtification Org Description',
    };
    const testMembershipNotificationData = {
        title: 'Test Membership Notification',
        message: 'This is a test membership notification',
        type: NotificationType.SYSTEM,
        priority: NotificationPriority.NORMAL,
    };

    const testUserNotificationData = {
        title: 'Test User Notification',
        message: 'This is a test user notification',
        type: NotificationType.SYSTEM,
        priority: NotificationPriority.HIGH,
    };

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(
            new ValidationPipe({
                whitelist: true,
                forbidNonWhitelisted: true,
                transform: true,
            }),
        );
        await app.init();

        dataSource = moduleFixture.get(DataSource);

        await dataSource.getRepository(Notification).delete({
            title: testMembershipNotificationData.title,
        });
        await dataSource.getRepository(Notification).delete({
            title: testUserNotificationData.title,
        });
        await  dataSource.getRepository(Organization)
            .createQueryBuilder()
            .delete()
            .where('name = :name', { name: testOrganization.name })
            .execute();

        await dataSource.getRepository(User).delete({ email: testUser.email });
        await dataSource.getRepository(User).delete({ email: testAdminUser.email });

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(testUser)
            .expect(201);

        user = await dataSource.getRepository(User).findOneOrFail({ where: { email: testUser.email } });

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(testAdminUser)
            .expect(201);

        adminUser = await dataSource.getRepository(User).findOneOrFail({ where: { email: testAdminUser.email } });

        adminUser.role = UserRole.ADMIN;
        await dataSource.getRepository(User).save(adminUser);

        const loginRes = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: testUser.email, password: testUser.password })
            .expect(200);

        jwtToken = loginRes.body.token;

        const adminLoginRes = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: testAdminUser.email, password: testAdminUser.password })
            .expect(200);

        adminJwtToken = adminLoginRes.body.token;

        const orgRes = await request(app.getHttpServer())
            .post('/organizations')
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send(testOrganization)
            .expect(201);

        organizationId = orgRes.body.id;

        await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/memberships/invite`)
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send({ email: testUser.email, role: MembershipRole.MEMBER })
            .expect(201);

        await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/memberships/accept`)
            .set('Authorization', `Bearer ${jwtToken}`)
            .expect(201);

        membership = await dataSource.getRepository(Membership).findOneOrFail({
            where: {
                user: { id: user.id },
                organization: { id: organizationId },
            },
            relations: ['user', 'organization'],
        });


        membershipNotification = dataSource.getRepository(Notification).create({
            membership,
            title: testMembershipNotificationData.title,
            message: testMembershipNotificationData.message,
            type: testMembershipNotificationData.type,
            priority: testMembershipNotificationData.priority,
        });
        await dataSource.getRepository(Notification).save(membershipNotification);

        userNotification = dataSource.getRepository(Notification).create({
            user,
            title: testUserNotificationData.title,
            message: testUserNotificationData.message,
            type: testUserNotificationData.type,
            priority: testUserNotificationData.priority,
        });
        await dataSource.getRepository(Notification).save(userNotification);
    });

    afterAll(async () => {
        await dataSource.getRepository(Notification).delete({
            title: testMembershipNotificationData.title,
        });
        await dataSource.getRepository(Notification).delete({
            title: testUserNotificationData.title,
        });
        await dataSource.getRepository(Organization).delete({ name: testOrganization.name });
        await dataSource.getRepository(User).delete({ email: testUser.email });
        await dataSource.getRepository(User).delete({ email: testAdminUser.email });

        await app.close();
    });

    describe('GET /notifications/organizations/:organizationId', () => {
        it('should return all membership notifications for the organization', async () => {
            const res = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.data.length).toBeGreaterThan(0);
            expect(res.body.data.some((n: any) => n.id === membershipNotification.id)).toBe(true);
        });

        it('should filter notifications by unreadOnly', async () => {
            const resUnread = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .query({ unreadOnly: true })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);
            console.log(resUnread.body.data);
            expect(resUnread.body.data.every((n: any) => n.readAt === null)).toBe(true);
        });

        it('should filter notifications by type', async () => {
            const resFiltered = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .query({ type: NotificationType.SYSTEM })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resFiltered.body.data.every((n: any) => n.type === NotificationType.SYSTEM)).toBe(true);
        });

        it('should filter notifications by priority', async () => {
            const resFiltered = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .query({ priority: NotificationPriority.NORMAL })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resFiltered.body.data.every((n: any) => n.priority === NotificationPriority.NORMAL)).toBe(true);
        });

        it('should support pagination', async () => {
            const res = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .query({ page: 1, limit: 10 })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('meta');
            expect(res.body.meta).toHaveProperty('totalItems');
            expect(res.body.meta).toHaveProperty('itemsPerPage');
            expect(res.body.meta).toHaveProperty('currentPage');
            expect(res.body.meta).toHaveProperty('totalPages');
        });
    });

    describe('GET /notifications/user', () => {
        it('should return all user notifications', async () => {
            const res = await request(app.getHttpServer())
                .get('/notifications/user')
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.data.some((n: any) => n.id === userNotification.id)).toBe(true);
        });

        it('should filter user notifications by unreadOnly', async () => {
            const resUnread = await request(app.getHttpServer())
                .get('/notifications/user')
                .query({ unreadOnly: true })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resUnread.body.data.every((n: any) => n.readAt === null)).toBe(true);
        });

        it('should filter user notifications by type', async () => {
            const resFiltered = await request(app.getHttpServer())
                .get('/notifications/user')
                .query({ type: NotificationType.SYSTEM })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resFiltered.body.data.every((n: any) => n.type === NotificationType.SYSTEM)).toBe(true);
        });

        it('should filter user notifications by priority', async () => {
            const resFiltered = await request(app.getHttpServer())
                .get('/notifications/user')
                .query({ priority: NotificationPriority.HIGH })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resFiltered.body.data.every((n: any) => n.priority === NotificationPriority.HIGH)).toBe(true);
        });
    });

    describe('PATCH /notifications/organizations/:organizationId/:id/read', () => {
        it('should mark membership notification as read', async () => {
            membershipNotification.readAt = undefined;
            await dataSource.getRepository(Notification).save(membershipNotification);

            const res = await request(app.getHttpServer())
                .patch(`/notifications/organizations/${organizationId}/${membershipNotification.id}/read`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('id', membershipNotification.id);
            expect(res.body.readAt).toBeDefined();

            const updatedNotification = await dataSource.getRepository(Notification).findOneByOrFail({ id: membershipNotification.id });
            expect(updatedNotification.readAt).toBeDefined();
        });
    });

    describe('PATCH /notifications/user/:id/read', () => {
        it('should mark user notification as read', async () => {
            userNotification.readAt = undefined;
            await dataSource.getRepository(Notification).save(userNotification);

            const res = await request(app.getHttpServer())
                .patch(`/notifications/user/${userNotification.id}/read`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('id', userNotification.id);
            expect(res.body.readAt).toBeDefined();

            const updatedNotification = await dataSource.getRepository(Notification).findOneByOrFail({ id: userNotification.id });
            expect(updatedNotification.readAt).toBeDefined();
        });
    });

    describe('PATCH /notifications/organizations/:organizationId/read-all', () => {
        it('should mark all membership notifications as read', async () => {
            membershipNotification.readAt = undefined;
            await dataSource.getRepository(Notification).save(membershipNotification);

            await request(app.getHttpServer())
                .patch(`/notifications/organizations/${organizationId}/read-all`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            const updatedNotification = await dataSource.getRepository(Notification).findOneByOrFail({ id: membershipNotification.id });
            expect(updatedNotification.readAt).toBeDefined();
        });
    });

    describe('PATCH /notifications/user/read-all', () => {
        it('should mark all user notifications as read', async () => {
            userNotification.readAt = undefined;
            await dataSource.getRepository(Notification).save(userNotification);

            await request(app.getHttpServer())
                .patch('/notifications/user/read-all')
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            const updatedNotification = await dataSource.getRepository(Notification).findOneByOrFail({ id: userNotification.id });
            expect(updatedNotification.readAt).toBeDefined();
        });
    });

    describe('POST /notifications/memberships/:membershipId', () => {
        it('should create a new membership notification (admin only)', async () => {
            const newNotificationData = {
                title: 'New Membership Notification',
                message: 'This is a new membership notification',
                type: NotificationType.ALERT,
                priority: NotificationPriority.HIGH,
            };

            const res = await request(app.getHttpServer())
                .post(`/notifications/memberships/${membership.id}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .send(newNotificationData)
                .expect(201);

            expect(res.body).toHaveProperty('id');
            expect(res.body.title).toBe(newNotificationData.title);
            expect(res.body.message).toBe(newNotificationData.message);
            expect(res.body.type).toBe(newNotificationData.type);
            expect(res.body.priority).toBe(newNotificationData.priority);

            await dataSource.getRepository(Notification).delete({ id: res.body.id });
        });

        it('should reject creation by non-admin user', async () => {
            const newNotificationData = {
                title: 'Unauthorized Notification',
                message: 'This should not be created',
                type: NotificationType.ALERT,
                priority: NotificationPriority.HIGH,
            };

            await request(app.getHttpServer())
                .post(`/notifications/memberships/${membership.id}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .send(newNotificationData)
                .expect(403);
        });
    });

    describe('POST /notifications/user/:userId', () => {
        it('should create a new user notification (admin only)', async () => {
            const newNotificationData = {
                title: 'New User Notification',
                message: 'This is a new user notification',
                type: NotificationType.ALERT,
                priority: NotificationPriority.LOW,
            };

            const res = await request(app.getHttpServer())
                .post(`/notifications/user/${user.id}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .send(newNotificationData)
                .expect(201);

            expect(res.body).toHaveProperty('id');
            expect(res.body.title).toBe(newNotificationData.title);
            expect(res.body.message).toBe(newNotificationData.message);
            expect(res.body.type).toBe(newNotificationData.type);
            expect(res.body.priority).toBe(newNotificationData.priority);

            await dataSource.getRepository(Notification).delete({ id: res.body.id });
        });

        it('should reject creation by non-admin user', async () => {
            const newNotificationData = {
                title: 'Unauthorized User Notification',
                message: 'This should not be created',
                type: NotificationType.ALERT,
                priority: NotificationPriority.LOW,
            };

            await request(app.getHttpServer())
                .post(`/notifications/user/${user.id}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .send(newNotificationData)
                .expect(403);
        });
    });

    describe('DELETE /notifications/memberships/:membershipId/:id', () => {
        it('should delete membership notification (admin only)', async () => {
            const notificationToDelete = dataSource.getRepository(Notification).create({
                membership,
                title: 'Notification to Delete',
                message: 'This notification will be deleted',
                type: NotificationType.SYSTEM,
                priority: NotificationPriority.LOW,
            });
            await dataSource.getRepository(Notification).save(notificationToDelete);

            await request(app.getHttpServer())
                .delete(`/notifications/memberships/${membership.id}/${notificationToDelete.id}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            const deletedNotification = await dataSource.getRepository(Notification).findOneBy({ id: notificationToDelete.id });
            expect(deletedNotification).toBeNull();
        });

        it('should reject deletion by non-admin user', async () => {
            await request(app.getHttpServer())
                .delete(`/notifications/memberships/${membership.id}/${membershipNotification.id}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(403);
        });
    });

    describe('DELETE /notifications/users/:userId/:id', () => {
        it('should delete user notification (admin only)', async () => {
            const notificationToDelete = dataSource.getRepository(Notification).create({
                user,
                title: 'User Notification to Delete',
                message: 'This user notification will be deleted',
                type: NotificationType.SYSTEM,
                priority: NotificationPriority.LOW,
            });
            await dataSource.getRepository(Notification).save(notificationToDelete);

            await request(app.getHttpServer())
                .delete(`/notifications/users/${user.id}/${notificationToDelete.id}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            const deletedNotification = await dataSource.getRepository(Notification).findOneBy({ id: notificationToDelete.id });
            expect(deletedNotification).toBeNull();
        });

        it('should reject deletion by non-admin user', async () => {
            await request(app.getHttpServer())
                .delete(`/notifications/users/${user.id}/${userNotification.id}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(403);
        });
    });

    describe('Error Handling', () => {
        it('should return 404 for non-existent notification', async () => {
            const nonExistentId = '00000000-0000-0000-0000-000000000000';

            await request(app.getHttpServer())
                .patch(`/notifications/organizations/${organizationId}/${nonExistentId}/read`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(404);
        });

        it('should return 400 for invalid UUID', async () => {
            await request(app.getHttpServer())
                .patch(`/notifications/organizations/${organizationId}/invalid-uuid/read`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(400);
        });

        it('should return 401 for unauthorized access', async () => {
            await request(app.getHttpServer())
                .get(`/notifications/organizations/${organizationId}`)
                .expect(401);
        });
    });
});