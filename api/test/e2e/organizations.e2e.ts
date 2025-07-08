import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import * as path from 'path';
import * as fs from 'fs';

describe('OrganizationsController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;
    let userJwtToken: string;
    let adminJwtToken: string;
    let organizationId: string;

    const testUser = {
        email: 'orgtestuser@organizations.de',
        password: 'Password123',
        firstName: 'OrgTestUserFirst',
        lastName: 'OrgTestUserLast',
    };

    const adminUser = {
        email: 'orgadminuser@organizations.de',
        password: 'AdminPass123',
        firstName: 'OrgTestAdminFirst',
        lastName: 'OrgTestAdminLast',
    };

    const testOrganization = {
        name: 'OrganizationsTestOrganization',
        description: 'Test Org Description',
    };

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
        await app.init();

        dataSource = moduleFixture.get(DataSource);
        const userRepo = dataSource.getRepository(User);
        const orgRepo = dataSource.getRepository(Organization);

        const emailsToDelete = [testUser.email, adminUser.email];
        await userRepo.delete(emailsToDelete.map(email => ({ email })));
        await orgRepo.createQueryBuilder()
            .delete()
            .where("name = :name", { name: testOrganization.name })
            .execute();


        await request(app.getHttpServer()).post('/auth/sign-up').send(testUser).expect(201);
        const userLogin = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: testUser.email, password: testUser.password })
            .expect(200);
        userJwtToken = userLogin.body.token;

        await request(app.getHttpServer()).post('/auth/sign-up').send(adminUser).expect(201);
        const adminEntity = await userRepo.findOneByOrFail({ email: adminUser.email });
        adminEntity.role = UserRole.ADMIN;
        await userRepo.save(adminEntity);
        const adminLogin = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: adminUser.email, password: adminUser.password })
            .expect(200);
        adminJwtToken = adminLogin.body.token;

        const orgRes = await request(app.getHttpServer())
            .post('/organizations')
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send(testOrganization)
            .expect(201);

        organizationId = orgRes.body.id;
    });
    afterAll(async () => {
        await app.close();
    });

    describe('POST /organizations', () => {
        it('creates a new organization', async () => {
            const newOrg = { name: 'New Org', description: 'New Org Description' };
            const res = await request(app.getHttpServer())
                .post('/organizations')
                .set('Authorization', `Bearer ${userJwtToken}`)
                .send(newOrg)
                .expect(201);

            expect(res.body).toHaveProperty('id');
            expect(res.body.name).toBe(newOrg.name);

            const orgRepo = dataSource.getRepository(Organization);
            await orgRepo.delete({ id: res.body.id });
        });

        it('fails without auth token', () =>
            request(app.getHttpServer()).post('/organizations').send({ name: 'Fail Org' }).expect(401));
    });

    describe('GET /organizations', () => {
        it('lists organizations for authorized user', async () => {
            const res = await request(app.getHttpServer())
                .get('/organizations')
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
        });

        it('fails without auth token', () =>
            request(app.getHttpServer()).get('/organizations').expect(401));
    });

    describe('GET /organizations/:organizationId', () => {
        it('retrieves organization by ID for member', async () => {
            const res = await request(app.getHttpServer())
                .get(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('id', organizationId);
            expect(res.body).toHaveProperty('name', testOrganization.name);
        });

        it('fails if user not authorized or member', () =>
            request(app.getHttpServer())
                .get(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${userJwtToken}`)
                .expect(403));
    });

    describe('PATCH /organizations/:organizationId', () => {
        it('allows ADMIN to update organization', async () => {
            const updatedData = { description: 'Updated Description' };
            const res = await request(app.getHttpServer())
                .patch(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .send(updatedData)
                .expect(200);

            expect(res.body.description).toBe(updatedData.description);
        });

        it('rejects non-ADMIN from updating organization', () =>
            request(app.getHttpServer())
                .patch(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${userJwtToken}`)
                .send({ description: 'Fail update' })
                .expect(403));
    });

    describe('Organizations Profile Picture Endpoints', () => {
        const imagePath = path.join(__dirname, 'assets', 'test-pfp.png');
        let uploadedPfpId: string;

        beforeAll(() => {
            if (!fs.existsSync(imagePath)) {
                throw new Error(`Test image not found at path: ${imagePath}`);
            }
        });

        it('uploads a profile picture and retrieves it via organization data', async () => {
            await request(app.getHttpServer())
                .put(`/organizations/${organizationId}/pfp`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .attach('file', fs.createReadStream(imagePath))
                .expect(200);

            const res = await request(app.getHttpServer())
                .get(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(res.body).toHaveProperty('profilePicture');
            expect(res.body.profilePicture).toHaveProperty('id');

            uploadedPfpId = res.body.profilePicture.id;
            expect(uploadedPfpId).toBeDefined();
        });

        it('fetches the uploaded profile picture by ID', async () => {
            const res = await request(app.getHttpServer())
                .get(`/organizations/${organizationId}/pfp/${uploadedPfpId}`)
                .expect(200);

            expect(res.headers['content-type']).toMatch(/image\/(jpeg|png)/);
            expect(res.headers['cache-control']).toBe('public, max-age=86400');
        });

        it('rejects upload attempt from non-ADMIN', async () => {
            await request(app.getHttpServer())
                .put(`/organizations/${organizationId}/pfp`)
                .set('Authorization', `Bearer ${userJwtToken}`)
                .attach('file', fs.createReadStream(imagePath))
                .expect(403);
        });
    });

    describe('DELETE /organizations/:organizationId', () => {
        it('rejects non-OWNER from deactivating organization', () =>
            request(app.getHttpServer())
                .delete(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${userJwtToken}`)
                .expect(403));

        it('allows OWNER to deactivate organization', () =>
            request(app.getHttpServer())
                .delete(`/organizations/${organizationId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200));
    });
});
