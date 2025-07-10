import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Notification } from '@/modules/notifications/entities/notification.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';

describe('NotificationsController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    let jwtToken: string;
    let user: User;
    let organization: Organization;
    let membership: Membership;
    let notification: Notification;


    const testUser = {
        email: 'user1@notifications.de',
        password: 'Password123',
        firstName: 'NotifyTest',
        lastName: 'User',
    };

    const testOrganizationName = 'NotificationTestOrganization';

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

        dataSource = moduleFixture.get(DataSource);

        await dataSource.getRepository(Organization).delete({ name: testOrganizationName });

        await dataSource.getRepository(User).delete({ email: testUser.email });

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(testUser)
            .expect(201);

        user = await dataSource.getRepository(User).findOneOrFail({ where: { email: testUser.email } });

        const loginRes = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: testUser.email, password: testUser.password })
            .expect(200);

        jwtToken = loginRes.body.token;

        const orgRes = await request(app.getHttpServer())
            .post('/organizations')
            .set('Authorization', `Bearer ${jwtToken}`)
            .send({ name: testOrganizationName })
            .expect(201);

        organization = orgRes.body;

        membership = await dataSource.getRepository(Membership).findOneOrFail({
            where: {
                user: { id: user.id },
                organization: { id: organization.id },
            },
            relations: ['user', 'organization'],
        });

        notification = dataSource.getRepository(Notification).create({
            membership,
            title: 'Test Notification',
            message: 'This is a test notification',
            read: false,
        });
        await dataSource.getRepository(Notification).save(notification);
    });

    afterAll(async () => {
        await app.close();
    });

    describe('GET /notifications/organizations/:organizationId', () => {
        it('should return all notifications for the organization', async () => {
            const res = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organization.id}`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.data.length).toBeGreaterThan(0);
            expect(res.body.data[0]).toHaveProperty('id', notification.id);
            expect(res.body.data[0]).toHaveProperty('title', 'Test Notification');
        });

        it('should filter notifications by read status', async () => {
            const resUnread = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organization.id}`)
                .query({ readFilter: false })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resUnread.body.data.some((n: any) => n.read === true)).toBe(false);

            notification.read = true;
            await dataSource.getRepository(Notification).save(notification);

            const resRead = await request(app.getHttpServer())
                .get(`/notifications/organizations/${organization.id}`)
                .query({ readFilter: true })
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(resRead.body.data.some((n: any) => n.read === false)).toBe(false);
        });
    });

    describe('PATCH /notifications/organizations/:organizationId/:id/read', () => {
        it('should mark notification as read', async () => {
            notification.read = false;
            await dataSource.getRepository(Notification).save(notification);

            const res = await request(app.getHttpServer())
                .patch(`/notifications/organizations/${organization.id}/${notification.id}/read`)
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('id', notification.id);
            expect(res.body.read).toBe(true);

            const updatedNotification = await dataSource.getRepository(Notification).findOneByOrFail({ id: notification.id });
            expect(updatedNotification.read).toBe(true);
        });
    });
});
