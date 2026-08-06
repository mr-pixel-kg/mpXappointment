import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';

import { createMockConfigService } from '../../test/mocks';
import { createMockI18nService } from '../../test/mocks/i18n.mock';
import { createMockMailProvider } from '../../test/mocks';
import { createMockUser, resetUserFactory } from '../../test/factories';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { MAIL_PROVIDER_TOKEN } from './constants/mail.constants';
import { MailService } from './mail.service';
import type { AppointmentEmailData, AttendeeEmailData } from './interfaces/mail.interface';
import { createElement } from 'react';

const mockRender = jest
  .fn()
  .mockImplementation((_component, options) =>
    Promise.resolve(options?.plainText ? 'Plain text email' : '<html>Mock Email</html>'),
  );

jest.mock('@react-email/render', () => ({
  render: (...args: unknown[]) => mockRender(...args),
}));

jest.mock('react', () => ({
  createElement: jest.fn((...args: unknown[]) => ({ type: args[0], props: args[1] })),
  forwardRef: jest.fn((render) => render),
  Fragment: Symbol('Fragment'),
  Children: {
    map: jest.fn(),
    forEach: jest.fn(),
    count: jest.fn(),
    only: jest.fn(),
    toArray: jest.fn(),
  },
}));

describe('MailService', () => {
  let service: MailService;
  let mockMailProvider: ReturnType<typeof createMockMailProvider>;
  let mockAuditService: jest.Mocked<AuditService>;
  let mockI18nService: jest.Mocked<I18nService>;

  beforeEach(async () => {
    resetUserFactory();

    mockMailProvider = createMockMailProvider();
    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;
    mockI18nService = createMockI18nService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailService,
        { provide: MAIL_PROVIDER_TOKEN, useValue: mockMailProvider },
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: AuditService, useValue: mockAuditService },
        { provide: I18nService, useValue: mockI18nService },
      ],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('sendEmailDirect', () => {
    it('should send email and log success audit', async () => {
      await service.sendEmailDirect({
        to: 'test@example.com',
        subject: 'Test Email',
        html: '<p>Test</p>',
        text: 'Test',
      });

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith({
        to: 'test@example.com',
        subject: 'Test Email',
        html: '<p>Test</p>',
        text: 'Test',
      });
      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorType: ActorType.SYSTEM,
          eventType: EventTypes.MAIL.SENT,
          status: AuditStatus.SUCCESS,
          resourceType: 'email',
        }),
      );
    });

    it('should log failure audit when email fails', async () => {
      mockMailProvider.sendEmail.mockRejectedValue(new Error('SMTP error'));

      await expect(
        service.sendEmailDirect({
          to: 'test@example.com',
          subject: 'Test',
          html: '<p>Test</p>',
        }),
      ).rejects.toThrow('SMTP error');

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.MAIL.FAILED,
          status: AuditStatus.FAILURE,
          errorMessage: 'SMTP error',
        }),
      );
    });

    it('should include metadata with recipient and subject', async () => {
      await service.sendEmailDirect({
        to: 'test@example.com',
        subject: 'Test Subject',
        html: '<p>Test</p>',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          metadata: expect.objectContaining({
            recipient: 'test@example.com',
            subject: 'Test Subject',
          }),
        }),
      );
    });

    it('should handle array of recipients', async () => {
      await service.sendEmailDirect({
        to: ['user1@example.com', 'user2@example.com'],
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: ['user1@example.com', 'user2@example.com'],
        }),
      );
    });

    it('should include duration in audit log', async () => {
      await service.sendEmailDirect({
        to: 'test@example.com',
        subject: 'Test',
        html: '<p>Test</p>',
      });

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          durationMs: expect.any(Number),
        }),
      );
    });
  });

  describe('verifyConnection', () => {
    it('should return true when provider verifies successfully', async () => {
      (mockMailProvider.verify as jest.Mock).mockResolvedValue(true);

      const result = await service.verifyConnection();

      expect(result).toBe(true);
      expect(mockMailProvider.verify).toHaveBeenCalled();
    });

    it('should return false when provider verification fails', async () => {
      (mockMailProvider.verify as jest.Mock).mockResolvedValue(false);

      const result = await service.verifyConnection();

      expect(result).toBe(false);
    });

    it('should return true when provider does not support verification', async () => {
      mockMailProvider.verify = undefined;

      const result = await service.verifyConnection();

      expect(result).toBe(true);
    });
  });

  describe('sendWelcomeEmail', () => {
    it('should render template and send welcome email', async () => {
      const user = createMockUser({ firstName: 'John', lastName: 'Doe' });

      await service.sendWelcomeEmail(user);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: user.email,
          subject: expect.stringContaining('Willkommen'),
          html: expect.any(String),
          text: expect.any(String),
        }),
      );
    });
  });

  describe('sendVerificationEmail', () => {
    it('should send verification email with token URL', async () => {
      const user = createMockUser();

      await service.sendVerificationEmail(user, 'verification-token-123');

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: user.email,
          subject: expect.stringContaining('Bestätige'),
        }),
      );
    });
  });

  describe('sendPasswordResetEmail', () => {
    it('should send password reset email with token URL', async () => {
      const user = createMockUser();

      await service.sendPasswordResetEmail(user, 'reset-token-456');

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: user.email,
          subject: expect.stringContaining('Passwort zurücksetzen'),
        }),
      );
    });
  });

  describe('sendLoginNotificationEmail', () => {
    it('should send login notification with metadata', async () => {
      const user = createMockUser();
      const metadata = {
        timestamp: new Date(),
        device: 'Desktop',
        browser: 'Chrome',
        location: 'New York, US',
        ipAddress: '192.168.1.1',
      };

      await service.sendLoginNotificationEmail(user, metadata);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: user.email,
          subject: expect.stringContaining('Anmeldung'),
        }),
      );
    });
  });

  describe('getUserName (via sendWelcomeEmail)', () => {
    it('should use full name when both first and last name exist', async () => {
      const user = createMockUser({ firstName: 'John', lastName: 'Doe' });

      await service.sendWelcomeEmail(user);

      expect(mockMailProvider.sendEmail).toHaveBeenCalled();
    });

    it('should use first name only when no last name', async () => {
      const user = createMockUser({
        firstName: 'John',
        lastName: undefined,
      });

      await service.sendWelcomeEmail(user);

      expect(mockMailProvider.sendEmail).toHaveBeenCalled();
    });

    it('should use email prefix when no names provided', async () => {
      const user = createMockUser({
        firstName: undefined,
        lastName: undefined,
        email: 'john.doe@example.com',
      });

      await service.sendWelcomeEmail(user);

      expect(mockMailProvider.sendEmail).toHaveBeenCalled();
    });
  });

  describe('sendAppointmentCreatedEmail', () => {
    const createAttendee = (overrides: Partial<AttendeeEmailData> = {}): AttendeeEmailData => ({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '+1234567890',
      language: 'en',
      ...overrides,
    });

    const createAppointment = (
      overrides: Partial<AppointmentEmailData> = {},
    ): AppointmentEmailData => ({
      appointmentId: 'appt-1',
      calendarName: 'Test Calendar',
      start: new Date('2025-06-15T10:00:00Z'),
      end: new Date('2025-06-15T11:00:00Z'),
      timezone: 'Europe/Berlin',
      status: 'confirmed',
      ...overrides,
    });

    it('should send appointment created email for pending appointment', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment({ status: 'pending' });

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        'https://confirm',
        'https://cancel',
      );

      expect(mockRender).toHaveBeenCalledTimes(2);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'jane@example.com',
          subject: expect.any(String),
          html: '<html>Mock Email</html>',
          text: 'Plain text email',
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({ isPending: true }),
        }),
      );
    });

    it('should send appointment created email for confirmed appointment', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment({ status: 'confirmed' });

      await service.sendAppointmentCreatedEmail(attendee, appointment, undefined, 'https://cancel');

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'jane@example.com',
          subject: expect.any(String),
          html: expect.any(String),
          text: expect.any(String),
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({ isPending: false }),
        }),
      );
    });

    it('should include confirmation and cancellation URLs', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment({ status: 'pending' });

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        'https://example.com/confirm/123',
        'https://example.com/cancel/123',
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            confirmationUrl: 'https://example.com/confirm/123',
            cancellationUrl: 'https://example.com/cancel/123',
            appointmentDate: expect.any(String),
            appointmentTime: expect.any(String),
            calendarName: 'Test Calendar',
          }),
        }),
      );
    });
  });

  describe('sendAppointmentConfirmedEmail', () => {
    const createAttendee = (overrides: Partial<AttendeeEmailData> = {}): AttendeeEmailData => ({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      language: 'en',
      ...overrides,
    });

    const createAppointment = (
      overrides: Partial<AppointmentEmailData> = {},
    ): AppointmentEmailData => ({
      appointmentId: 'appt-2',
      calendarName: 'Confirmed Calendar',
      start: new Date('2025-07-20T14:00:00Z'),
      end: new Date('2025-07-20T15:00:00Z'),
      timezone: 'Europe/Berlin',
      status: 'confirmed',
      ...overrides,
    });

    it('should send confirmed email with cancellation URL', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment();

      await service.sendAppointmentConfirmedEmail(
        attendee,
        appointment,
        'https://example.com/cancel/456',
      );

      expect(mockRender).toHaveBeenCalledTimes(2);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'jane@example.com',
          subject: expect.any(String),
          html: '<html>Mock Email</html>',
          text: 'Plain text email',
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            cancellationUrl: 'https://example.com/cancel/456',
            calendarName: 'Confirmed Calendar',
          }),
        }),
      );
    });

    it('should handle date/time formatting', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment({
        start: new Date('2025-12-25T09:30:00Z'),
        end: new Date('2025-12-25T10:30:00Z'),
        timezone: 'America/New_York',
      });

      await service.sendAppointmentConfirmedEmail(
        attendee,
        appointment,
        'https://example.com/cancel/789',
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            appointmentDate: expect.any(String),
            appointmentTime: expect.any(String),
          }),
        }),
      );

      const callArgs = (createElement as jest.Mock).mock.calls[0][1].data;
      expect(typeof callArgs.appointmentDate).toBe('string');
      expect(callArgs.appointmentDate.length).toBeGreaterThan(0);
      expect(typeof callArgs.appointmentTime).toBe('string');
      expect(callArgs.appointmentTime).toContain(' - ');
    });
  });

  describe('sendAppointmentCancelledEmail', () => {
    const createAttendee = (overrides: Partial<AttendeeEmailData> = {}): AttendeeEmailData => ({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      language: 'en',
      ...overrides,
    });

    const createAppointment = (
      overrides: Partial<AppointmentEmailData> = {},
    ): AppointmentEmailData => ({
      appointmentId: 'appt-3',
      calendarName: 'Cancelled Calendar',
      start: new Date('2025-08-10T16:00:00Z'),
      end: new Date('2025-08-10T17:00:00Z'),
      timezone: 'Europe/Berlin',
      status: 'cancelled',
      ...overrides,
    });

    it('should send cancelled email with reason', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment();

      await service.sendAppointmentCancelledEmail(attendee, appointment, 'Schedule conflict');

      expect(mockRender).toHaveBeenCalledTimes(2);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'jane@example.com',
          subject: expect.any(String),
          html: '<html>Mock Email</html>',
          text: 'Plain text email',
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            reason: 'Schedule conflict',
            calendarName: 'Cancelled Calendar',
          }),
        }),
      );
    });

    it('should send cancelled email without reason', async () => {
      const attendee = createAttendee();
      const appointment = createAppointment();

      await service.sendAppointmentCancelledEmail(attendee, appointment);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'jane@example.com',
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({ reason: undefined }),
        }),
      );
    });
  });

  describe('sendAppointmentOwnerNotification', () => {
    const createOwner = () =>
      createMockUser({ firstName: 'Owner', lastName: 'Smith', email: 'owner@example.com' });

    const createAttendee = (overrides: Partial<AttendeeEmailData> = {}): AttendeeEmailData => ({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      phone: '+1234567890',
      language: 'en',
      ...overrides,
    });

    const createAppointment = (
      overrides: Partial<AppointmentEmailData> = {},
    ): AppointmentEmailData => ({
      appointmentId: 'appt-4',
      calendarName: 'Owner Calendar',
      start: new Date('2025-09-01T08:00:00Z'),
      end: new Date('2025-09-01T09:00:00Z'),
      timezone: 'Europe/Berlin',
      status: 'confirmed',
      ...overrides,
    });

    it('should send new booking notification to owner', async () => {
      const owner = createOwner();
      const attendee = createAttendee();
      const appointment = createAppointment();

      await service.sendAppointmentOwnerNotification(
        owner,
        attendee,
        appointment,
        'created',
        'https://dashboard.example.com/appointments/appt-4',
      );

      expect(mockRender).toHaveBeenCalledTimes(2);

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'owner@example.com',
          subject: expect.any(String),
          html: '<html>Mock Email</html>',
          text: 'Plain text email',
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'created',
            attendeeName: 'Jane Doe',
            attendeeEmail: 'jane@example.com',
            attendeePhone: '+1234567890',
            dashboardUrl: 'https://dashboard.example.com/appointments/appt-4',
            calendarName: 'Owner Calendar',
          }),
        }),
      );
    });

    it('should send cancellation notification with cancelledBy', async () => {
      const owner = createOwner();
      const attendee = createAttendee();
      const appointment = createAppointment({ status: 'cancelled' });

      await service.sendAppointmentOwnerNotification(
        owner,
        attendee,
        appointment,
        'cancelled',
        'https://dashboard.example.com/appointments/appt-4',
        'attendee',
        'No longer available',
      );

      expect(mockMailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'owner@example.com',
          subject: expect.any(String),
        }),
      );

      expect(createElement).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          data: expect.objectContaining({
            eventType: 'cancelled',
            cancelledBy: 'attendee',
            reason: 'No longer available',
          }),
        }),
      );
    });
  });

  describe('sendEmail (queue vs direct)', () => {
    it('should use queue when available', async () => {
      const mockQueue = {
        add: jest.fn().mockResolvedValue({ id: 'job-1' }),
      };

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          MailService,
          { provide: MAIL_PROVIDER_TOKEN, useValue: mockMailProvider },
          {
            provide: ConfigService,
            useValue: createMockConfigService({
              mail: {
                API_MAIL_PROVIDER: 'smtp',
                API_MAIL_FROM_NAME: 'Test App',
                API_MAIL_FROM_ADDRESS: 'test@example.com',
                API_MAIL_QUEUE_ENABLED: true,
              } as never,
            }),
          },
          { provide: AuditService, useValue: mockAuditService },
          { provide: I18nService, useValue: mockI18nService },
          { provide: 'BullQueue_mail', useValue: mockQueue },
        ],
      }).compile();

      const queuedService = module.get<MailService>(MailService);
      const user = createMockUser({ firstName: 'Queue', lastName: 'User' });

      await queuedService.sendWelcomeEmail(user);

      expect(mockQueue.add).toHaveBeenCalledWith(
        'welcome',
        expect.objectContaining({
          type: 'welcome',
          options: expect.objectContaining({
            to: user.email,
            subject: expect.any(String),
          }),
        }),
        expect.objectContaining({
          priority: expect.any(Number),
        }),
      );

      expect(mockMailProvider.sendEmail).not.toHaveBeenCalled();

      expect(mockAuditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.MAIL.QUEUED,
          status: AuditStatus.SUCCESS,
        }),
      );
    });
  });

  describe('appointment date formatting', () => {
    const attendee = (language: 'en' | 'de'): AttendeeEmailData => ({
      firstName: 'Jane',
      lastName: 'Doe',
      email: 'jane@example.com',
      language,
    });

    const appointment = (
      start: string,
      end: string,
      timezone = 'Europe/Berlin',
    ): AppointmentEmailData => ({
      appointmentId: 'appt-range',
      calendarName: 'Range Calendar',
      start: new Date(start),
      end: new Date(end),
      timezone,
      status: 'confirmed',
    });

    function renderedDate(): string {
      const calls = (createElement as jest.Mock).mock.calls;
      return calls[calls.length - 1][1].data.appointmentDate;
    }

    function renderedTime(): string {
      const calls = (createElement as jest.Mock).mock.calls;
      return calls[calls.length - 1][1].data.appointmentTime;
    }

    const allDayAppointment = (
      startDate: string,
      endDate: string,
      timezone = 'Europe/Berlin',
    ): AppointmentEmailData => ({
      appointmentId: 'appt-all-day',
      calendarName: 'Range Calendar',
      start: new Date(`${startDate}T00:00:00Z`),
      end: new Date(`${endDate}T00:00:00Z`),
      allDay: { startDate, endDate },
      timezone,
      status: 'confirmed',
    });

    it('renders a single weekday-style date for same-day appointments (en)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        appointment('2030-06-17T08:00:00Z', '2030-06-17T15:00:00Z'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Monday, June 17, 2030');
    });

    it('renders a single weekday-style date for same-day appointments (de)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('de'),
        appointment('2030-06-17T08:00:00Z', '2030-06-17T15:00:00Z'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Montag, 17. Juni 2030');
    });

    it('renders a date range for multi-day appointments (en)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        appointment('2030-06-17T07:00:00Z', '2030-06-21T15:00:00Z'),
        'https://cancel',
      );

      const value = renderedDate();
      expect(value).toContain('17');
      expect(value).toContain('21');
      expect(value).toContain('2030');
      expect(value).not.toBe('Monday, June 17, 2030');
    });

    it('renders a date range for multi-day appointments (de)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('de'),
        appointment('2030-06-17T07:00:00Z', '2030-06-21T15:00:00Z'),
        'https://cancel',
      );

      const value = renderedDate();
      expect(value).toContain('17');
      expect(value).toContain('21');
      expect(value).toContain('Juni');
    });

    it('decides single-day vs range using the appointment timezone', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        appointment('2030-06-17T22:30:00Z', '2030-06-17T23:30:00Z', 'Europe/Berlin'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Tuesday, June 18, 2030');

      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        appointment('2030-06-17T22:30:00Z', '2030-06-17T23:30:00Z', 'UTC'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Monday, June 17, 2030');

      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        appointment('2030-06-17T23:30:00Z', '2030-06-18T00:30:00Z', 'UTC'),
        'https://cancel',
      );

      const utcSpanValue = renderedDate();
      expect(utcSpanValue).toContain('17');
      expect(utcSpanValue).toContain('18');
    });

    it('renders the localized all-day label instead of a time range (en)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        allDayAppointment('2030-06-17', '2030-06-20'),
        'https://cancel',
      );

      expect(renderedTime()).toBe('All day');
      expect(renderedTime()).not.toContain(' - ');
    });

    it('renders the localized all-day label instead of a time range (de)', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('de'),
        allDayAppointment('2030-06-17', '2030-06-20'),
        'https://cancel',
      );

      expect(renderedTime()).toBe('Ganztägig');
    });

    it('renders the inclusive last date for multi-day all-day appointments', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        allDayAppointment('2030-06-17', '2030-06-20'),
        'https://cancel',
      );

      const value = renderedDate();
      expect(value).toContain('June 17');
      expect(value).toContain('19');
      expect(value).toContain('2030');
      expect(value).not.toContain('June 20');
    });

    it('renders a single date when an all-day appointment covers one day', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        allDayAppointment('2030-06-17', '2030-06-18'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Monday, June 17, 2030');
    });

    it('ignores the appointment timezone when formatting all-day dates', async () => {
      await service.sendAppointmentConfirmedEmail(
        attendee('en'),
        allDayAppointment('2030-06-17', '2030-06-18', 'Pacific/Auckland'),
        'https://cancel',
      );

      expect(renderedDate()).toBe('Monday, June 17, 2030');
    });

    it('renders a range in the created, cancelled and owner notification emails', async () => {
      const span = appointment('2030-06-17T07:00:00Z', '2030-06-21T15:00:00Z');

      await service.sendAppointmentCreatedEmail(
        attendee('en'),
        span,
        'https://confirm',
        'https://cancel',
      );
      const createdValue = renderedDate();

      await service.sendAppointmentCancelledEmail(attendee('en'), span);
      const cancelledValue = renderedDate();

      await service.sendAppointmentOwnerNotification(
        createMockUser({ firstName: 'Owner', lastName: 'Smith', email: 'owner@example.com' }),
        attendee('en'),
        span,
        'created',
        'https://dashboard',
      );
      const ownerValue = renderedDate();

      for (const value of [createdValue, cancelledValue, ownerValue]) {
        expect(value).toContain('17');
        expect(value).toContain('21');
      }
    });
  });
});
