import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { DataSource, Repository } from 'typeorm';
import { Calendar } from '@/modules/calendars/entities/calendar.entity';
import { TimeSegment } from '@/modules/time-segments/entities/time-segment.entity';
import { DateTime } from 'luxon';

const TEST_CALENDAR_NAME = 'AppointmentsTestCalendar';
const TEST_APPOINTMENT_CALENDAR_NAME = 'AppointmentsTestAppointment';
const TEST_CALENDAR_ALLOWED_SLOT_SIZES = [30, 60];
const FAKE_CALENDAR_ID = '00000000-0000-0000-0000-000000000000';

describe('AppointmentsController (e2e)', () => {
    let app: INestApplication;
    let dataSource: DataSource;
    let calendarRepo: Repository<Calendar>;
    let segmentRepo: Repository<TimeSegment>;

    let testCalendar: Calendar;
    let testSegment: TimeSegment;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();
        app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
        await app.init();

        dataSource = app.get(DataSource);
        segmentRepo = dataSource.getRepository(TimeSegment);
        calendarRepo = dataSource.getRepository(Calendar);

        const existingCalendar = await calendarRepo.findOne({
            where: { name: TEST_APPOINTMENT_CALENDAR_NAME },
            relations: ['timeSegments'],
        });

        if (existingCalendar) {
            await segmentRepo.delete({ calendar: { id: existingCalendar.id } });
            await calendarRepo.delete({ id: existingCalendar.id });
        }

        const existingMainCalendar = await calendarRepo.findOne({
            where: { name: TEST_CALENDAR_NAME },
            relations: ['timeSegments'],
        });
        if (existingMainCalendar) {
            await segmentRepo.delete({ calendar: { id: existingMainCalendar.id } });
            await calendarRepo.delete({ id: existingMainCalendar.id });
        }

        testCalendar = calendarRepo.create({
            name: TEST_CALENDAR_NAME,
            allowedSlotSizes: TEST_CALENDAR_ALLOWED_SLOT_SIZES,
        });
        await calendarRepo.save(testCalendar);

        testSegment = segmentRepo.create({
            calendar: testCalendar,
            rrule: 'FREQ=DAILY;INTERVAL=1',
            startTime: '09:00',
            endTime: '17:00',
        });
        await segmentRepo.save(testSegment);
    });

    afterAll(async () => {
        await app.close();
    });

    it('should create a valid appointment successfully', async () => {
        const start = DateTime.utc().set({ hour: 10, minute: 0, second: 0, millisecond: 0 }).toISO();
        const end = DateTime.utc().set({ hour: 10, minute: 30, second: 0, millisecond: 0 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start, end })
            .expect(201);

        expect(response.body).toHaveProperty('id');
        expect(new Date(response.body.start).toISOString()).toBe(start);
        expect(new Date(response.body.end).toISOString()).toBe(end);
    });

    it('should fail if calendar not found', async () => {
        const start = DateTime.utc().set({ hour: 10, minute: 0 }).toISO();
        const end = DateTime.utc().set({ hour: 10, minute: 30 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${FAKE_CALENDAR_ID}`)
            .send({ start, end })
            .expect(404);

        expect(response.body.message).toEqual('Calendar not found');
    });

    it('should fail if start or end time invalid', async () => {
        const start = 'invalid-date';
        const end = DateTime.utc().set({ hour: 10, minute: 30 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start, end })
            .expect(400);

        expect(response.body.message).toEqual(["start must be a valid ISO 8601 date string"]);
    });

    it('should fail if duration not allowed', async () => {
        const start = DateTime.utc().set({ hour: 10, minute: 0 }).toISO();
        const end = DateTime.utc().set({ hour: 11, minute: 15 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start, end })
            .expect(400);

        expect(response.body.message).toContain('Appointment duration of');
    });

    it('should fail if appointment outside time segments', async () => {
        const start = DateTime.utc().set({ hour: 8, minute: 0 }).toISO();
        const end = DateTime.utc().set({ hour: 8, minute: 30 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start, end })
            .expect(400);

        expect(response.body.message).toEqual('Appointment does not fall within any defined time segment');
    });

    it('should fail if appointment overlaps existing appointment', async () => {
        const start1 = DateTime.utc().set({ hour: 11, minute: 0 }).toISO();
        const end1 = DateTime.utc().set({ hour: 11, minute: 30 }).toISO();

        await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start: start1, end: end1 })
            .expect(201);

        const start2 = DateTime.utc().set({ hour: 11, minute: 15 }).toISO();
        const end2 = DateTime.utc().set({ hour: 11, minute: 45 }).toISO();

        const response = await request(app.getHttpServer())
            .post(`/appointments/${testCalendar.id}`)
            .send({ start: start2, end: end2 })
            .expect(400);

        expect(response.body.message).toEqual('Appointment overlaps with another booking');
    });
});
