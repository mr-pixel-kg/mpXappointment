import { Test, TestingModule } from '@nestjs/testing';
import {BadRequestException, INestApplication, ValidationPipe} from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import {UserRole} from "../../src/modules/users/enums/user-role.enum";

describe('AuthController (e2e)', () => {
    let app: INestApplication;
    let jwtToken: string;
    let adminJwtToken: string;
    let dataSource: DataSource;

    const testUser = {
        email: 'testuser@auth.de',
        password: 'Password123',
        firstName: 'AuthTestUser1First',
        lastName: 'AuthTestUser1Last',
    };

    const adminUser = {
        email: 'adminuser@auth.de',
        password: 'AdminPass123',
        firstName: 'AuthTestUser2First',
        lastName: 'AuthTestUser2Last',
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

        const userRepo = dataSource.getRepository(User);

        await userRepo.delete({ email: testUser.email });
        await userRepo.delete({ email: adminUser.email });



    });
    afterAll(async () => {
        await app.close();
    });

    describe('/auth/sign-up (POST)', () => {
        it('should register a normal user', async () => {
            const res = await request(app.getHttpServer())
                .post('/auth/sign-up')
                .send(testUser)
                .expect(201);

            expect(res.body).toHaveProperty('id');
            expect(res.body.role).toBe('user');

        });

        it('should register an admin user', async () => {
            const res = await request(app.getHttpServer())
                .post('/auth/sign-up')
                .send(adminUser)
                .expect(201);

            expect(res.body).toHaveProperty('id');

            const userRepo = dataSource.getRepository(User);
            const user = await userRepo.findOneByOrFail({ email: adminUser.email });
            user.role = UserRole.ADMIN;
            await userRepo.save(user);
        });
    });

    describe('/auth/sign-in (POST)', () => {
        it('should login as user and return JWT token', async () => {
            const res = await request(app.getHttpServer())
                .post('/auth/sign-in')
                .send({
                    email: testUser.email,
                    password: testUser.password,
                })
                .expect(200);

            expect(res.body).toHaveProperty('token');
            jwtToken = res.body.token;
        });

        it('should login as admin and return JWT token', async () => {
            const res = await request(app.getHttpServer())
                .post('/auth/sign-in')
                .send({
                    email: adminUser.email,
                    password: adminUser.password,
                })
                .expect(200);

            expect(res.body).toHaveProperty('token');
            adminJwtToken = res.body.token;
        });
    });

    describe('/auth/me (GET)', () => {
        it('should return normal user info', async () => {
            const res = await request(app.getHttpServer())
                .get('/auth/me')
                .set('Authorization', `Bearer ${jwtToken}`)
                .expect(200);

            expect(res.body.email).toBe(testUser.email);
            expect(res.body.role).toBe('user');
        });

        it('should return admin user info', async () => {
            const res = await request(app.getHttpServer())
                .get('/auth/me')
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(res.body.email).toBe(adminUser.email);
            expect(res.body.role).toBe('admin');
        });

        it('should fail without token', async () => {
            await request(app.getHttpServer())
                .get('/auth/me')
                .expect(401);
        });
    });
});
