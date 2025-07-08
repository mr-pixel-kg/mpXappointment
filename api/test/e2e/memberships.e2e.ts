import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AppModule } from '@/app.module';
import { DataSource, Repository } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import {Organization} from "../../src/modules/organizations/entities/organization.entity";

describe('MembershipsController (e2e)', () => {
    let app: INestApplication;
    let httpServer: any;
    let dataSource: DataSource;

    let userRepo: Repository<User>;
    let organizationRepo: Repository<Organization>;
    let user1Token: string;
    let user2Token: string;
    let organizationId: string;

    const user1 = {
        email: 'user1@memberships.de',
        password: 'testpass',
        firstName: 'MembershipsTestUser1First',
        lastName: 'MembershipsTestUser1Last',
    };

    const user2 = {
        email: 'user2@memberships.de',
        password: 'testpass',
        firstName: 'MembershipsTestUser2First',
        lastName: 'MembershipsTestUser2Last',
    };

    const testOrganizationName = 'Test Organization';

    beforeAll(async () => {
        const moduleFixture = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
        await app.init();

        httpServer = app.getHttpServer();
        dataSource = app.get(DataSource);
        userRepo = dataSource.getRepository(User);
        organizationRepo = dataSource.getRepository(Organization);

        await userRepo.delete([
            { email: user1.email },
            { email: user2.email },
        ]);

        const orgToDelete = await organizationRepo.findOne({ where: { name: testOrganizationName } });
        if (orgToDelete) {
            await organizationRepo.delete({ id: orgToDelete.id });
        }
        await userRepo.delete([
            { email: user1.email },
            { email: user2.email },
        ]);

        await request(httpServer).post('/auth/sign-up').send(user1).expect(201);
        await request(httpServer).post('/auth/sign-up').send(user2).expect(201);

        const login1 = await request(httpServer)
            .post('/auth/sign-in')
            .send({ email: user1.email, password: user1.password })
            .expect(200);
        user1Token = login1.body.token;

        const login2 = await request(httpServer)
            .post('/auth/sign-in')
            .send({ email: user2.email, password: user2.password })
            .expect(200);
        user2Token = login2.body.token;
    });


    afterAll(async () => {
        await app.close();
    });

    it('User1 creates an organization', async () => {
        const res = await request(httpServer)
            .post('/organizations')
            .set('Authorization', `Bearer ${user1Token}`)
            .send({ name: testOrganizationName });

        expect(res.status).toBe(201);
        organizationId = res.body.id;
    });

    it('User1 invites User2 to the organization', async () => {
        const res = await request(httpServer)
            .post(`/organizations/${organizationId}/memberships/invite`)
            .set('Authorization', `Bearer ${user1Token}`)
            .send({ email: user2.email, role: MembershipRole.MEMBER });

        expect(res.status).toBe(201);
    });

    it('User2 accepts the invitation', async () => {
        const res = await request(httpServer)
            .post(`/organizations/${organizationId}/memberships/accept`)
            .set('Authorization', `Bearer ${user2Token}`);

        expect(res.status).toBe(201);
        expect(res.body.organizationId).toBe(organizationId);
    });

    it('User1 checks the membership list', async () => {
        const res = await request(httpServer)
            .get(`/organizations/${organizationId}/memberships`)
            .set('Authorization', `Bearer ${user1Token}`);

        expect(res.status).toBe(200);
        const emails = res.body.data.map((m: any) => m.user.email);
        expect(emails).toContain(user1.email);
        expect(emails).toContain(user2.email);
    });

    describe('PATCH /organizations/:organizationId - Permissions', () => {
        const updatedDataByUser2 = { description: 'Updated by User2' };

        it('rejects non-ADMIN (User2) from updating organization', async () => {
            const res = await request(httpServer)
                .patch(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${user2Token}`)
                .send(updatedDataByUser2);

            expect(res.status).toBe(403);
        });

        it('User1 promotes User2 to ADMIN', async () => {
            const memberships = await request(httpServer)
                .get(`/organizations/${organizationId}/memberships`)
                .set('Authorization', `Bearer ${user1Token}`);

            expect(memberships.status).toBe(200);

            const user2Membership = memberships.body.data.find(
                (m: any) => m.user.email === user2.email,
            );

            expect(user2Membership).toBeDefined();

            const res = await request(httpServer)
                .patch(`/organizations/${organizationId}/memberships/${user2Membership.user.id}/role`)
                .set('Authorization', `Bearer ${user1Token}`)
                .send({ role: MembershipRole.ADMIN });

            expect(res.status).toBe(200);
        });

        it('allows new ADMIN (User2) to update organization', async () => {
            const res = await request(httpServer)
                .patch(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${user2Token}`)
                .send(updatedDataByUser2);

            expect(res.status).toBe(200);
        });
    });

    it('User2 leaves the organization', async () => {
        const res = await request(httpServer)
            .post(`/organizations/${organizationId}/memberships/leave`)
            .set('Authorization', `Bearer ${user2Token}`);

        expect(res.status).toBe(204);
    });

    it('User1 confirms User2 is no longer a member', async () => {
        const res = await request(httpServer)
            .get(`/organizations/${organizationId}/memberships`)
            .set('Authorization', `Bearer ${user1Token}`);

        expect(res.status).toBe(200);
        const emails = res.body.data.map((m: any) => m.user.email);
        expect(emails).not.toContain(user2.email);
    });
});
