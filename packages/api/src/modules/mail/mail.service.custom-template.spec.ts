import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { I18nService } from 'nestjs-i18n';

import { createMockConfigService, createMockMailProvider } from '../../test/mocks';
import { createMockI18nService } from '../../test/mocks/i18n.mock';
import { AuditService } from '../audit/audit.service';
import { MailTemplatesService } from '../mail-templates/mail-templates.service';
import { MailTemplateType } from '../mail-templates/enums/mail-template-type.enum';
import { MAIL_PROVIDER_TOKEN } from './constants/mail.constants';
import { MailService } from './mail.service';
import { TemplateEngineService } from './template-engine/template-engine.service';
import { templateConfig as createdConfig } from './templates/AppointmentCreatedEmail';
import type { AppointmentEmailData, AttendeeEmailData } from './interfaces/mail.interface';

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

const ORG_ID = 'org-1';
const FORM_ID = 'form-1';

const attendee: AttendeeEmailData = {
  email: 'attendee@example.com',
  name: 'Alex Müller',
  language: 'de',
} as AttendeeEmailData;

const appointment: AppointmentEmailData = {
  start: new Date('2026-01-25T13:00:00.000Z'),
  end: new Date('2026-01-25T14:00:00.000Z'),
  timezone: 'Europe/Berlin',
  calendarName: 'Main Calendar',
  status: 'confirmed',
} as AppointmentEmailData;

const activeTemplate = {
  id: 'tpl-1',
  templateType: MailTemplateType.APPOINTMENT_CREATED,
  language: 'de',
  body: '<p>{{ translations.heading }}</p>',
  subjectTemplate: 'Custom {{ data.calendarName }}',
  isActive: true,
};

describe('MailService custom templates', () => {
  let service: MailService;
  let mailProvider: ReturnType<typeof createMockMailProvider>;
  let mailTemplatesService: { findActiveTemplate: jest.Mock; getConfig: jest.Mock };
  let templateEngineService: { render: jest.Mock; renderSubject: jest.Mock };

  const buildService = async (overrides: {
    mailTemplatesService?: unknown;
    templateEngineService?: unknown;
  }): Promise<MailService> => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailService,
        { provide: MAIL_PROVIDER_TOKEN, useValue: mailProvider },
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: AuditService, useValue: { log: jest.fn() } },
        { provide: I18nService, useValue: createMockI18nService() },
        { provide: MailTemplatesService, useValue: overrides.mailTemplatesService },
        { provide: TemplateEngineService, useValue: overrides.templateEngineService },
      ],
    }).compile();

    return module.get<MailService>(MailService);
  };

  beforeEach(async () => {
    mailProvider = createMockMailProvider();
    mailTemplatesService = {
      findActiveTemplate: jest.fn().mockResolvedValue(activeTemplate),
      getConfig: jest.fn().mockReturnValue(createdConfig),
    };
    templateEngineService = {
      render: jest.fn().mockResolvedValue('<p>Custom body</p>'),
      renderSubject: jest.fn().mockResolvedValue('Custom Main Calendar'),
    };

    service = await buildService({ mailTemplatesService, templateEngineService });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('sendAppointmentCreatedEmail', () => {
    it('should use the custom body and subject when an active template exists', async () => {
      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(mailTemplatesService.findActiveTemplate).toHaveBeenCalledWith(
        MailTemplateType.APPOINTMENT_CREATED,
        'de',
        ORG_ID,
        FORM_ID,
      );
      expect(templateEngineService.render).toHaveBeenCalledWith(
        activeTemplate.body,
        expect.objectContaining({ translations: expect.any(Object), data: expect.any(Object) }),
      );
      expect(mailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: attendee.email,
          subject: 'Custom Main Calendar',
        }),
      );
    });

    it('should forward an unsupported attendee language to the lookup unchanged', async () => {
      await service.sendAppointmentCreatedEmail(
        { ...attendee, language: 'fr' } as AttendeeEmailData,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(mailTemplatesService.findActiveTemplate).toHaveBeenCalledWith(
        MailTemplateType.APPOINTMENT_CREATED,
        'fr',
        ORG_ID,
        FORM_ID,
      );
      expect(mailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Custom Main Calendar' }),
      );
    });

    it('should pass the rendered custom body into the template component', async () => {
      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      const props = mockRender.mock.calls[0][0].props as Record<string, unknown>;

      expect(props.customBody).toBe('<p>Custom body</p>');
      expect(props.legal).toBeDefined();
    });

    it('should strip footer from the variables handed to the engine', async () => {
      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      const [, variables] = templateEngineService.render.mock.calls[0];

      expect(variables.translations).not.toHaveProperty('footer');
      expect(variables.data.calendarName).toBe('Main Calendar');
    });

    it('should fall back to the default subject when the template has none', async () => {
      mailTemplatesService.findActiveTemplate.mockResolvedValue({
        ...activeTemplate,
        subjectTemplate: null,
      });

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(templateEngineService.renderSubject).not.toHaveBeenCalled();
      expect(mailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({ subject: expect.stringContaining('Main Calendar') }),
      );
    });

    it('should fall back to the default subject when the rendered subject is empty', async () => {
      templateEngineService.renderSubject.mockResolvedValue('');

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      const [{ subject }] = mailProvider.sendEmail.mock.calls[0];

      expect(subject).not.toBe('');
      expect(subject).toContain('Main Calendar');
    });

    it('should send the default email when no template context is given', async () => {
      await service.sendAppointmentCreatedEmail(attendee, appointment);

      expect(mailTemplatesService.findActiveTemplate).not.toHaveBeenCalled();
      expect(templateEngineService.render).not.toHaveBeenCalled();
      expect(mailProvider.sendEmail).toHaveBeenCalled();
    });

    it('should send the default email when no active template is found', async () => {
      mailTemplatesService.findActiveTemplate.mockResolvedValue(null);

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(templateEngineService.render).not.toHaveBeenCalled();
      expect(mailProvider.sendEmail).toHaveBeenCalled();
    });

    it('should send the default email when the engine throws', async () => {
      templateEngineService.render.mockRejectedValue(new Error('render exploded'));

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(mailProvider.sendEmail).toHaveBeenCalledWith(
        expect.objectContaining({ subject: expect.stringContaining('Main Calendar') }),
      );
    });

    it('should send the default email when the lookup throws', async () => {
      mailTemplatesService.findActiveTemplate.mockRejectedValue(new Error('db down'));

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(mailProvider.sendEmail).toHaveBeenCalled();
    });
  });

  describe('optional dependencies', () => {
    it('should send the default email without the templates service', async () => {
      service = await buildService({
        mailTemplatesService: undefined,
        templateEngineService,
      });

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(templateEngineService.render).not.toHaveBeenCalled();
      expect(mailProvider.sendEmail).toHaveBeenCalled();
    });

    it('should send the default email without the template engine', async () => {
      service = await buildService({
        mailTemplatesService,
        templateEngineService: undefined,
      });

      await service.sendAppointmentCreatedEmail(
        attendee,
        appointment,
        undefined,
        undefined,
        undefined,
        { organizationId: ORG_ID, formId: FORM_ID },
      );

      expect(mailTemplatesService.findActiveTemplate).not.toHaveBeenCalled();
      expect(mailProvider.sendEmail).toHaveBeenCalled();
    });
  });
});
