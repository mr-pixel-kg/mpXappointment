import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { UserRole } from '@/modules/users/enums/user-role.enum';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';

describe('TimeSegmentsController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;
    let memberJwtToken: string;
    let adminJwtToken: string;
    let nonMemberJwtToken: string;
    let organizationId: string;
    let calendarId: string;
    let secondCalendarId: string;

    const memberUser = {
        email: 'member@timesegements.de',
        password: 'MemberPass123',
        firstName: 'TimeSegmentMember1First',
        lastName: 'TimeSegmentMember1Last',
    };

    const adminUser = {
        email: 'admin@timesegements.de',
        password: 'AdminPass123',
        firstName: 'TimeSegmentAdminFirst',
        lastName: 'TimeSegmentAdminLast',
    };

    const nonMemberUser = {
        email: 'nonmember@timesegements.de',
        password: 'OutsiderPass123',
        firstName: 'TimeSegmentNonMemberFirst',
        lastName: 'TimeSegmentNonMemberLast',
    };

    const testOrganization = {
        name: 'TimeSegmentsTestOrganization',
        description: 'Test Organization for Time Segments',
    };

    const testCalendar = {
        name: 'TimeSegmentsTestCalendar1',
        tags: ['testing', 'primary'],
    };

    const secondTestCalendar = {
        name: 'TimeSegmentsTestCalendar2',
        tags: ['testing', 'secondary'],
    };

    const validTimeSegments = [
        {
            rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
            startTime: '09:00:00',
            endTime: '12:00:00',
            availabilityType: 'available',
        },
        {
            rrule: 'FREQ=WEEKLY;BYDAY=TU,TH',
            startTime: '14:00:00',
            endTime: '17:00:00',
            availabilityType: 'available',
        },
    ];

    const overlappingTimeSegments = [
        {
            rrule: 'FREQ=WEEKLY;BYDAY=MO',
            startTime: '09:00:00',
            endTime: '12:00:00',
            availabilityType: 'available',
        },
        {
            rrule: 'FREQ=WEEKLY;BYDAY=MO',
            startTime: '11:00:00',
            endTime: '14:00:00',
            availabilityType: 'available',
        },
    ];

    const cleanupTestData = async () => {
        const userRepo = dataSource.getRepository(User);
        const orgRepo = dataSource.getRepository(Organization);
        const calendarRepo = dataSource.getRepository(Calendar);
        const timeSegmentRepo = dataSource.getRepository(TimeSegment);

        await timeSegmentRepo.clear();
        await calendarRepo.delete({ name: testCalendar.name });
        await calendarRepo.delete({ name: secondTestCalendar.name });
        await orgRepo.delete({ name: testOrganization.name });
        await userRepo.delete([
            { email: memberUser.email },
            { email: adminUser.email },
            { email: nonMemberUser.email },
        ]);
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

        await cleanupTestData();

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(memberUser)
            .expect(201);

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(adminUser)
            .expect(201);

        await request(app.getHttpServer())
            .post('/auth/sign-up')
            .send(nonMemberUser)
            .expect(201);

        const adminEntity = await userRepo.findOneByOrFail({ email: adminUser.email });
        adminEntity.role = UserRole.ADMIN;
        await userRepo.save(adminEntity);
        const memberLogin = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: memberUser.email, password: memberUser.password })
            .expect(200);
        memberJwtToken = memberLogin.body.token;

        const adminLogin = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: adminUser.email, password: adminUser.password })
            .expect(200);
        adminJwtToken = adminLogin.body.token;

        const nonMemberLogin = await request(app.getHttpServer())
            .post('/auth/sign-in')
            .send({ email: nonMemberUser.email, password: nonMemberUser.password })
            .expect(200);
        nonMemberJwtToken = nonMemberLogin.body.token;

        const orgRes = await request(app.getHttpServer())
            .post('/organizations')
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send(testOrganization)
            .expect(201);
        organizationId = orgRes.body.id;

        await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/memberships/invite`)
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send({ email: memberUser.email, role: MembershipRole.MEMBER })
            .expect(201);

        await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/memberships/accept`)
            .set('Authorization', `Bearer ${memberJwtToken}`)
            .expect(201);

        const calendarRes = await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/calendars`)
            .set('Authorization', `Bearer ${memberJwtToken}`)
            .send(testCalendar)
            .expect(201);
        calendarId = calendarRes.body.id;

        const secondCalendarRes = await request(app.getHttpServer())
            .post(`/organizations/${organizationId}/calendars`)
            .set('Authorization', `Bearer ${adminJwtToken}`)
            .send(secondTestCalendar)
            .expect(201);
        secondCalendarId = secondCalendarRes.body.id;
    });

    afterAll(async () => {
        await cleanupTestData();
        await app.close();
    });

    describe('PUT /time-segments/:calendarId (Bulk Update)', () => {
        afterEach(async () => {
            const timeSegmentRepo = dataSource.getRepository(TimeSegment);
            await timeSegmentRepo.clear();
        });

        it('should successfully bulk update time segments for organization member', async () => {
            const res = await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(2);
            expect(res.body[0]).toHaveProperty('id');
            expect(res.body[0]).toHaveProperty('rrule', validTimeSegments[0].rrule);
            expect(res.body[0]).toHaveProperty('startTime', validTimeSegments[0].startTime);
            expect(res.body[0]).toHaveProperty('endTime', validTimeSegments[0].endTime);
        });

        it('should successfully bulk update time segments for admin', async () => {
            const res = await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .send(validTimeSegments)
                .expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(2);
        });

        it('should replace existing time segments with new ones', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(200);

            const newSegments = [
                {
                    rrule: 'FREQ=DAILY',
                    startTime: '08:00:00',
                    endTime: '16:00:00',
                    availabilityType: 'available',
                },
            ];

            const res = await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(newSegments)
                .expect(200);

            expect(res.body).toHaveLength(1);
            expect(res.body[0]).toHaveProperty('rrule', 'FREQ=DAILY');
        });

        it('should fail with invalid RRULE format', async () => {
            const invalidSegments = [
                {
                    rrule: 'INVALID_RRULE_FORMAT',
                    startTime: '09:00:00',
                    endTime: '12:00:00',
                },
            ];

            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(invalidSegments)
                .expect(400);
        });

        it('should detect and reject overlapping time segments', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(overlappingTimeSegments)
                .expect(400);
        });

        it('should fail with non-existent calendar ID', async () => {
            const fakeCalendarId = '00000000-0000-0000-0000-000000000000';

            await request(app.getHttpServer())
                .put(`/time-segments/${fakeCalendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(404);
        });

        it('should fail without authentication', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .send(validTimeSegments)
                .expect(401);
        });

        it('should fail for non-organization member', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${nonMemberJwtToken}`)
                .send(validTimeSegments)
                .expect(403);
        });

        it('should handle empty time segments array', async () => {
            const res = await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send([])
                .expect(200);

            expect(res.body).toHaveLength(0);
        });

        it('should validate time segment DTO fields', async () => {
            const invalidSegments = [
                {
                    rrule: 'FREQ=WEEKLY;BYDAY=MO',
                },
            ];

            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(invalidSegments)
                .expect(400);
        });

        it('should handle complex RRULE patterns', async () => {
            const complexSegments = [
                {
                    rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR;BYHOUR=9;BYMINUTE=0',
                    startTime: '09:00:00',
                    endTime: '10:00:00',
                    availabilityType: 'available',
                },
                {
                    rrule: 'FREQ=MONTHLY;BYMONTHDAY=1,15;BYHOUR=14',
                    startTime: '14:00:00',
                    endTime: '15:00:00',
                    availabilityType: 'available',
                },
            ];

            const res = await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(complexSegments)
                .expect(200);

            expect(res.body).toHaveLength(2);
        });
    });

    describe('GET /time-segments/:calendarId (Find All by Calendar)', () => {
        beforeEach(async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(200);
        });

        afterEach(async () => {
            const timeSegmentRepo = dataSource.getRepository(TimeSegment);
            await timeSegmentRepo.clear();
        });

        it('should retrieve time segments for organization member', async () => {
            const res = await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(2);
            expect(res.body[0]).toHaveProperty('id');
            expect(res.body[0]).toHaveProperty('rrule');
            expect(res.body[0]).toHaveProperty('startTime');
            expect(res.body[0]).toHaveProperty('endTime');
            expect(res.body[0]).not.toHaveProperty('calendar');
        });

        it('should retrieve time segments for admin', async () => {
            const res = await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${adminJwtToken}`)
                .expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(2);
        });

        it('should return empty array for calendar with no time segments', async () => {
            const res = await request(app.getHttpServer())
                .get(`/time-segments/${secondCalendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body).toHaveLength(0);
        });

        it('should return time segments ordered by start time', async () => {
            const res = await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            expect(res.body).toHaveLength(2);
            expect(res.body[0].startTime).toBe('09:00:00');
            expect(res.body[1].startTime).toBe('14:00:00');
        });

        it('should fail with non-existent calendar ID', async () => {
            const fakeCalendarId = '00000000-0000-0000-0000-000000000000';

            await request(app.getHttpServer())
                .get(`/time-segments/${fakeCalendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(404);

        });

        it('should fail without authentication', async () => {
            await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .expect(401);
        });

        it('should fail for non-organization member', async () => {
            await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${nonMemberJwtToken}`)
                .expect(403);
        });
    });

    describe('Time Segments Data Persistence', () => {
        it('should persist time segments across requests', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(200);

            const res = await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            expect(res.body).toHaveLength(2);
            expect(res.body[0]).toHaveProperty('createdAt');
            expect(res.body[0]).toHaveProperty('updatedAt');

            const timeSegmentRepo = dataSource.getRepository(TimeSegment);
            await timeSegmentRepo.clear();
        });

        it('should handle calendar deletion cascade', async () => {
            await request(app.getHttpServer())
                .put(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(validTimeSegments)
                .expect(200);

            const beforeDelete = await request(app.getHttpServer())
                .get(`/time-segments/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            expect(beforeDelete.body).toHaveLength(2);

            await request(app.getHttpServer())
                .delete(`/organizations/${organizationId}/calendars/${calendarId}`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .expect(200);

            const timeSegmentRepo = dataSource.getRepository(TimeSegment);
            const remainingSegments = await timeSegmentRepo.find({
                where: { calendar: { id: calendarId } },
            });

            expect(remainingSegments).toHaveLength(0);

            const calendarRes = await request(app.getHttpServer())
                .post(`/organizations/${organizationId}/calendars`)
                .set('Authorization', `Bearer ${memberJwtToken}`)
                .send(testCalendar)
                .expect(201);
            calendarId = calendarRes.body.id;
        });
    });
});