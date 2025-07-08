import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';

describe('UsersController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;

    let userJwtToken: string;
    let adminJwtToken: string;
    let anotherUserJwtToken: string;

    let userId: string;
    let adminId: string;

    const testUser = {
        email: 'testuser@users.de',
        password: 'Password123',
        firstName: 'Test',
        lastName: 'User',
    };

    const adminUser = {
        email: 'adminuser@users.de',
        password: 'AdminPass123',
        firstName: 'Admin',
        lastName: 'User',
    };

    const anotherUser = {
        email: 'anotheruser@users.de',
        password: 'Password123',
        firstName: 'Another',
        lastName: 'User',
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

        const emailsToDelete = [
            testUser.email,
            anotherUser.email,
            adminUser.email,
        ];

        await userRepo.delete(emailsToDelete.map(email => ({ email })));

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(testUser)
            .expect(201);

        const userLoginResponse = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: testUser.email, password: testUser.password })
            .expect(200);

        userJwtToken = userLoginResponse.body.token;

        const createdUser = await userRepo.findOneByOrFail({ email: testUser.email });
        userId = createdUser.id;

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(anotherUser)
            .expect(201);

        const anotherUserLoginResponse = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: anotherUser.email, password: anotherUser.password })
            .expect(200);

        anotherUserJwtToken = anotherUserLoginResponse.body.token;

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(adminUser)
            .expect(201);

        const adminEntity = await userRepo.findOneByOrFail({ email: adminUser.email });
        adminEntity.role = UserRole.ADMIN;
        await userRepo.save(adminEntity);

        const adminLoginResponse = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: adminUser.email, password: adminUser.password })
            .expect(200);

        adminJwtToken = adminLoginResponse.body.token;
        adminId = adminEntity.id;
    });

    afterAll(async () => {
        await app.close();
    });

    describe('GET /users', () => {
        it('should allow ADMIN to get all users', async () => {
            const res = await request(app.getHttpServer())
                .get('/users')
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(Array.isArray(res.body.data)).toBe(true);
        });

        it('should NOT allow normal USER to get all users', async () => {
            await request(app.getHttpServer())
                .get('/users')
                .set('Authorization', `Bearer ${userJwtToken}`)
                .expect(403);
        });
    });

    describe('GET /users/:id', () => {
        it('should allow anyone to fetch a user by ID', async () => {
            const res = await request(app.getHttpServer())
                .get(`/users/${userId}`)
                .expect(200);

            expect(res.body).toHaveProperty('email', testUser.email);
        });
    });

    describe('PATCH /users', () => {
        it('should allow normal USER to update themselves', async () => {
            const res = await request(app.getHttpServer())
                .patch('/users')
                .set('Authorization', `Bearer ${userJwtToken}`)
                .send({ firstName: 'Updated' })
                .expect(200);

            expect(res.body.firstName).toBe('Updated');
        });

        it('should NOT allow PATCH without token', async () => {
            await request(app.getHttpServer())
                .patch('/users')
                .send({ firstName: 'ShouldFail' })
                .expect(401);
        });

        it('should NOT allow ADMIN to update themselves via this endpoint', async () => {
            await request(app.getHttpServer())
                .patch('/users')
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .send({ firstName: 'Invalid' })
                .expect(403);
        });
    });

    describe('DELETE /users/:id', () => {
        it('should allow ADMIN to delete a user by ID', async () => {
            await request(app.getHttpServer())
                .delete(`/users/${userId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);
        });

        it('should NOT allow normal USER to delete any user', async () => {
            await request(app.getHttpServer())
                .delete(`/users/${adminId}`)
                .set('Authorization', `Bearer ${anotherUserJwtToken}`)
                .expect(403);
        });
    });
});
