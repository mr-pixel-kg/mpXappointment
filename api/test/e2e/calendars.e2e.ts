import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource } from 'typeorm';
import { User } from '@/modules/users/entities/user.entity';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import * as fs from "node:fs";
import * as path from "node:path";

describe('CalendarsController (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let userJwtToken: string;
  let organizationId: string;
  let calendarId: string;

  const testUser = {
    email: 'calendartestuser@calendars.de',
    password: 'Password123!',
    firstName: 'Calendar',
    lastName: 'Tester',
  };

  const testOrganization = {
    name: 'CalendarTestOrganization',
    description: 'Organization for calendar tests',
  };

  const testCalendar = {
    name: 'CalendarTestCalendar',
    tags: ['work', 'events'],
    allowedSlotSizes: [15, 30, 60],
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    dataSource = app.get(DataSource);

    const userRepo = dataSource.getRepository(User);
    const orgRepo = dataSource.getRepository(Organization);
    const calendarRepo = dataSource.getRepository('Calendar');

    await userRepo.delete({ email: testUser.email });

    const existingOrg = await orgRepo.findOne({
      where: { name: testOrganization.name },
    });
    if (existingOrg) {
      await calendarRepo.delete({ organization: { id: existingOrg.id } });

      await orgRepo.delete({ id: existingOrg.id });
    }

    await request(app.getHttpServer())
      .post('/auth/sign-up')
      .send(testUser)
      .expect(201);

    const signInRes = await request(app.getHttpServer())
      .post('/auth/sign-in')
      .send({ email: testUser.email, password: testUser.password })
      .expect(200);

    userJwtToken = signInRes.body.token;

    const orgRes = await request(app.getHttpServer())
      .post('/organizations')
      .set('Authorization', `Bearer ${userJwtToken}`)
      .send(testOrganization)
      .expect(201);

    organizationId = orgRes.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /organizations/:organizationId/calendars - create calendar', async () => {
    const response = await request(app.getHttpServer())
      .post(`/organizations/${organizationId}/calendars`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .send(testCalendar)
      .expect(201);

    expect(response.body).toHaveProperty('id');
    expect(response.body.name).toBe(testCalendar.name);
    expect(response.body.allowedSlotSizes).toEqual(
      expect.arrayContaining(testCalendar.allowedSlotSizes),
    );
    calendarId = response.body.id;
  });

  it('GET /organizations/:organizationId/calendars - get all calendars', async () => {
    const response = await request(app.getHttpServer())
      .get(`/organizations/${organizationId}/calendars`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .expect(200);

    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.find((c) => c.id === calendarId)).toBeDefined();
  });

  it('GET /organizations/:organizationId/calendars/:calendarId - get calendar by id', async () => {
    const response = await request(app.getHttpServer())
      .get(`/organizations/${organizationId}/calendars/${calendarId}`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .expect(200);

    expect(response.body.id).toBe(calendarId);
    expect(response.body.name).toBe(testCalendar.name);
  });

  it('PATCH /organizations/:organizationId/calendars/:calendarId - update calendar', async () => {
    const updatedName = 'Updated Calendar Name';

    const response = await request(app.getHttpServer())
      .patch(`/organizations/${organizationId}/calendars/${calendarId}`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .send({ name: updatedName })
      .expect(200);

    expect(response.body.id).toBe(calendarId);
    expect(response.body.name).toBe(updatedName);
  });

  it('GET /:organizationId/calendars/:calendarId/available-slots - get available slots', async () => {
    const from = new Date().toISOString();
    const to = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    const response = await request(app.getHttpServer())
      .get(`/${organizationId}/calendars/${calendarId}/available-slots`)
      .query({ from, to, slotSize: 30 })
      .expect(200);

    expect(response.body).toBeDefined();
  });

  describe('Calendar Icon Endpoints', () => {
    const iconPath = path.join(__dirname, 'assets', 'test-calendar-icon.png');
    let uploadedIconId: string;

    beforeAll(() => {
      if (!fs.existsSync(iconPath)) {
        throw new Error(`Test icon not found at path: ${iconPath}`);
      }
    });

    it('uploads a calendar icon', async () => {
      const res = await request(app.getHttpServer())
          .put(`/organizations/${organizationId}/calendars/${calendarId}/icon`)
          .set('Authorization', `Bearer ${userJwtToken}`)
          .attach('file', fs.createReadStream(iconPath))
          .expect(200);

      expect(res.body.icon).toHaveProperty('id');
      uploadedIconId = res.body.icon.id;
      expect(uploadedIconId).toBeDefined();
    });

    it('fetches the uploaded calendar icon by ID', async () => {
      const res = await request(app.getHttpServer())
          .get(
              `/organizations/${organizationId}/calendars/${calendarId}/icons/${uploadedIconId}`,
          )
          .expect(200);

      expect(res.headers['content-type']).toMatch(/image\/(jpeg|png)/);
      expect(res.headers['cache-control']).toBe('public, max-age=86400');
    });

    it('returns 404 for non-existent calendar icon', async () => {
      await request(app.getHttpServer())
          .get(
              `/organizations/${organizationId}/calendars/${calendarId}/icons/00000000-0000-0000-0000-000000000000`,
          )
          .expect(404);
    });
  });


  it('DELETE /organizations/:organizationId/calendars/:calendarId - delete calendar', async () => {
    await request(app.getHttpServer())
      .delete(`/organizations/${organizationId}/calendars/${calendarId}`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .expect(200);
  });

  it('GET deleted calendar should return 404', async () => {
    await request(app.getHttpServer())
      .get(`/organizations/${organizationId}/calendars/${calendarId}`)
      .set('Authorization', `Bearer ${userJwtToken}`)
      .expect(404);
  });
});
