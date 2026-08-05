import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { I18nService } from 'nestjs-i18n';
import { IsNull } from 'typeorm';

import { createMockConfigService, createMockRepository } from '../../test/mocks';
import type { MockRepository } from '../../test/mocks';
import { createMockI18nService } from '../../test/mocks/i18n.mock';
import { ActorType, EventTypes } from '../audit/constants/audit.constants';
import { AuditService } from '../audit/audit.service';
import { TemplateEngineService } from '../mail/template-engine/template-engine.service';
import { MailTemplate } from './entities/mail-template.entity';
import { MailTemplateType } from './enums/mail-template-type.enum';
import { MailTemplatesService } from './mail-templates.service';

jest.mock('@react-email/render', () => ({
  render: jest.fn().mockResolvedValue('<html>rendered</html>'),
}));

const ORG_ID = 'org-1';
const FORM_ID = 'form-1';
const TYPE = MailTemplateType.APPOINTMENT_CREATED;

const createTemplate = (overrides: Partial<MailTemplate> = {}): MailTemplate =>
  ({
    id: 'tpl-1',
    templateType: TYPE,
    language: 'de',
    subjectTemplate: 'Termin',
    body: '<p>{{ translations.heading }}</p>',
    isActive: true,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-02'),
    ...overrides,
  }) as MailTemplate;

describe('MailTemplatesService', () => {
  let service: MailTemplatesService;
  let repository: MockRepository<MailTemplate>;
  let auditService: { log: jest.Mock };

  beforeEach(async () => {
    repository = createMockRepository<MailTemplate>();
    auditService = { log: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailTemplatesService,
        TemplateEngineService,
        { provide: getRepositoryToken(MailTemplate), useValue: repository },
        { provide: AuditService, useValue: auditService },
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: I18nService, useValue: createMockI18nService() },
      ],
    }).compile();

    service = module.get<MailTemplatesService>(MailTemplatesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('getConfig', () => {
    it('should return the config for a known type', () => {
      expect(service.getConfig(TYPE).type).toBe(TYPE);
    });

    it('should throw for an unknown type', () => {
      expect(() => service.getConfig('nope' as MailTemplateType)).toThrow(NotFoundException);
    });
  });

  describe('getDefaultBody', () => {
    it('should return the default body of the config', () => {
      expect(service.getDefaultBody(TYPE)).toBe(service.getConfig(TYPE).defaultBody);
    });
  });

  describe('findAllByForm', () => {
    it('should map templates to responses scoped to the form', async () => {
      repository.find!.mockResolvedValue([createTemplate()]);

      const result = await service.findAllByForm(ORG_ID, FORM_ID);

      expect(repository.find).toHaveBeenCalledWith({
        where: { organization: { id: ORG_ID }, form: { id: FORM_ID } },
        order: { templateType: 'ASC' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].isDefault).toBe(false);
    });

    it('should sort the shared template ahead of language-specific ones', async () => {
      repository.find!.mockResolvedValue([
        createTemplate({ id: 'en-tpl', language: 'en' }),
        createTemplate({ id: 'shared-tpl', language: null }),
        createTemplate({ id: 'de-tpl', language: 'de' }),
      ]);

      const result = await service.findAllByForm(ORG_ID, FORM_ID);

      expect(result.map((template) => template.id)).toEqual(['shared-tpl', 'de-tpl', 'en-tpl']);
      expect(result[0].resolvedFrom).toBe('shared');
      expect(result[1].resolvedFrom).toBe('language');
    });
  });

  describe('findOne', () => {
    it('should return the stored template', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ body: '<p>stored</p>' }));

      const result = await service.findOne(ORG_ID, FORM_ID, TYPE, 'de');

      expect(result.body).toBe('<p>stored</p>');
      expect(result.isDefault).toBe(false);
      expect(result.id).toBe('tpl-1');
    });

    it('should return a synthetic default when none is stored', async () => {
      repository.findOne!.mockResolvedValue(null);

      const result = await service.findOne(ORG_ID, FORM_ID, TYPE, 'de');

      expect(result).toEqual({
        id: '',
        templateType: TYPE,
        language: 'de',
        resolvedFrom: 'default',
        subjectTemplate: null,
        body: service.getDefaultBody(TYPE),
        isActive: true,
        isDefault: true,
        createdAt: null,
        updatedAt: null,
      });
    });

    it('should throw for an unknown type before querying', async () => {
      await expect(
        service.findOne(ORG_ID, FORM_ID, 'nope' as MailTemplateType, 'de'),
      ).rejects.toThrow(NotFoundException);
      expect(repository.findOne).not.toHaveBeenCalled();
    });

    it('should look up the shared row with IsNull', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ id: 'shared-1', language: null }));

      const result = await service.findOne(ORG_ID, FORM_ID, TYPE, null);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: IsNull(),
        },
      });
      expect(result.resolvedFrom).toBe('shared');
      expect(result.language).toBeNull();
    });

    it('should fall back to the shared row when the language has none', async () => {
      repository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(
          createTemplate({ id: 'shared-1', language: null, body: '<p>shared</p>' }),
        );

      const result = await service.findOne(ORG_ID, FORM_ID, TYPE, 'en');

      expect(result.resolvedFrom).toBe('shared');
      expect(result.body).toBe('<p>shared</p>');
    });

    it('should not attempt a shared fallback when already asking for the shared row', async () => {
      repository.findOne!.mockResolvedValue(null);

      const result = await service.findOne(ORG_ID, FORM_ID, TYPE, null);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
      expect(result.resolvedFrom).toBe('default');
      expect(result.language).toBeNull();
    });
  });

  describe('upsert', () => {
    const dto = { body: '<p>{{ translations.heading }}</p>' };

    beforeEach(() => {
      repository.create!.mockImplementation((value) => value as MailTemplate);
      repository.save!.mockImplementation((value) =>
        Promise.resolve({ ...createTemplate(), ...(value as MailTemplate) }),
      );
    });

    it('should create a template when none exists', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto, 'user-1');

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: 'de',
          body: dto.body,
        }),
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.not.objectContaining({ id: expect.anything() }),
      );
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          actorId: 'user-1',
          actorType: ActorType.USER,
          eventType: EventTypes.MAIL_TEMPLATE.CREATED,
          resourceType: 'mail_template',
          resourceName: `${TYPE}:de`,
        }),
      );
    });

    it('should update the existing template and keep its id', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ id: 'existing-1' }));

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ id: 'existing-1' }));
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: EventTypes.MAIL_TEMPLATE.UPDATED }),
      );
    });

    it('should preserve isActive false', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', { ...dto, isActive: false });

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ isActive: false }));
    });

    it('should default isActive to true when absent everywhere', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ isActive: true }));
    });

    it('should inherit isActive from the existing template', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ isActive: false }));

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);

      expect(repository.create).toHaveBeenCalledWith(expect.objectContaining({ isActive: false }));
    });

    it('should let an empty subject template overwrite the stored one', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ subjectTemplate: 'Alt' }));

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', { ...dto, subjectTemplate: '' });

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ subjectTemplate: '' }),
      );
    });

    it('should inherit the subject template when absent', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ subjectTemplate: 'Alt' }));

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ subjectTemplate: 'Alt' }),
      );
    });

    it('should fall back to null when no subject template exists', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ subjectTemplate: null }),
      );
    });

    it('should reject a body with syntax errors', async () => {
      repository.findOne!.mockResolvedValue(null);

      await expect(
        service.upsert(ORG_ID, FORM_ID, TYPE, 'de', { body: '{% unknowntag %}' }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should reject a subject template with syntax errors', async () => {
      repository.findOne!.mockResolvedValue(null);

      await expect(
        service.upsert(ORG_ID, FORM_ID, TYPE, 'de', {
          ...dto,
          subjectTemplate: '{% unknowntag %}',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should invalidate the cached active template', async () => {
      repository.findOne!.mockResolvedValue(null);
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      repository.findOne!.mockClear();

      await service.upsert(ORG_ID, FORM_ID, TYPE, 'de', dto);
      repository.findOne!.mockResolvedValue(null);
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(repository.findOne).toHaveBeenCalled();
    });

    it('should persist the shared row with a null language', async () => {
      repository.findOne!.mockResolvedValue(null);

      const result = await service.upsert(ORG_ID, FORM_ID, TYPE, null, dto, 'user-1');

      expect(repository.findOne).toHaveBeenCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: IsNull(),
        },
      });
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ language: null, body: dto.body }),
      );
      expect(result.resolvedFrom).toBe('shared');
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ resourceName: `${TYPE}:shared` }),
      );
    });

    it('should invalidate every language when the shared row changes', async () => {
      repository.findOne!.mockResolvedValue(createTemplate({ body: '<p>old</p>' }));
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      await service.findActiveTemplate(TYPE, 'en', ORG_ID, FORM_ID);
      await service.findActiveTemplate(TYPE, 'fr', ORG_ID, FORM_ID);

      repository.findOne!.mockResolvedValue(null);
      await service.upsert(ORG_ID, FORM_ID, TYPE, null, dto);

      const updated = createTemplate({ language: null, body: '<p>new</p>' });
      repository.findOne!.mockResolvedValue(updated);

      for (const language of ['de', 'en', 'fr']) {
        expect(await service.findActiveTemplate(TYPE, language, ORG_ID, FORM_ID)).toBe(updated);
      }
    });

    it('should keep other template types cached when the shared row changes', async () => {
      const other = createTemplate({ id: 'other-type' });
      repository.findOne!.mockResolvedValue(other);
      await service.findActiveTemplate(
        MailTemplateType.APPOINTMENT_CANCELLED,
        'de',
        ORG_ID,
        FORM_ID,
      );

      repository.findOne!.mockResolvedValue(null);
      await service.upsert(ORG_ID, FORM_ID, TYPE, null, dto);
      repository.findOne!.mockClear();

      const result = await service.findActiveTemplate(
        MailTemplateType.APPOINTMENT_CANCELLED,
        'de',
        ORG_ID,
        FORM_ID,
      );

      expect(result).toBe(other);
      expect(repository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should remove the template and log the deletion', async () => {
      const template = createTemplate();
      repository.findOne!.mockResolvedValue(template);

      await service.delete(ORG_ID, FORM_ID, TYPE, 'de', 'user-1');

      expect(repository.remove).toHaveBeenCalledWith(template);
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.MAIL_TEMPLATE.DELETED,
          resourceId: 'tpl-1',
          resourceName: `${TYPE}:de`,
        }),
      );
    });

    it('should throw without side effects when the template is missing', async () => {
      repository.findOne!.mockResolvedValue(null);

      await expect(service.delete(ORG_ID, FORM_ID, TYPE, 'de')).rejects.toThrow(NotFoundException);
      expect(repository.remove).not.toHaveBeenCalled();
      expect(auditService.log).not.toHaveBeenCalled();
    });

    it('should remove the shared row without touching language rows', async () => {
      const shared = createTemplate({ id: 'shared-1', language: null });
      repository.findOne!.mockResolvedValue(shared);

      await service.delete(ORG_ID, FORM_ID, TYPE, null, 'user-1');

      expect(repository.findOne).toHaveBeenCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: IsNull(),
        },
      });
      expect(repository.remove).toHaveBeenCalledWith(shared);
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ resourceName: `${TYPE}:shared` }),
      );
    });
  });

  describe('unlinkLanguage', () => {
    beforeEach(() => {
      repository.create!.mockImplementation((value) => value as MailTemplate);
      repository.save!.mockImplementation((value) =>
        Promise.resolve({ ...createTemplate(), ...(value as MailTemplate) }),
      );
    });

    it('should copy the shared body into a language row', async () => {
      repository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(
          createTemplate({
            id: 'shared-1',
            language: null,
            body: '<p>shared</p>',
            subjectTemplate: 'Shared subject',
          }),
        )
        .mockResolvedValueOnce(null);

      const result = await service.unlinkLanguage(ORG_ID, FORM_ID, TYPE, 'en', 'user-1');

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'en',
          body: '<p>shared</p>',
          subjectTemplate: 'Shared subject',
        }),
      );
      expect(result.resolvedFrom).toBe('language');
      expect(result.language).toBe('en');
    });

    it('should copy the built-in default when nothing is customized', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.unlinkLanguage(ORG_ID, FORM_ID, TYPE, 'en');

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({ language: 'en', body: service.getDefaultBody(TYPE) }),
      );
    });

    it('should be idempotent when the language is already unlinked', async () => {
      const existing = createTemplate({ id: 'en-1', language: 'en', body: '<p>own</p>' });
      repository.findOne!.mockResolvedValue(existing);

      const result = await service.unlinkLanguage(ORG_ID, FORM_ID, TYPE, 'en');

      expect(repository.save).not.toHaveBeenCalled();
      expect(auditService.log).not.toHaveBeenCalled();
      expect(result.id).toBe('en-1');
      expect(result.body).toBe('<p>own</p>');
    });
  });

  describe('findActiveTemplate', () => {
    it('should return the form scoped template', async () => {
      const template = createTemplate();
      repository.findOne!.mockResolvedValue(template);

      const result = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(result).toBe(template);
      expect(repository.findOne).toHaveBeenCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: 'de',
          isActive: true,
        },
      });
    });

    it('should fall back to the organization template', async () => {
      const orgTemplate = createTemplate({ id: 'org-tpl' });
      repository
        .findOne!.mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(orgTemplate);

      const result = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(result).toBe(orgTemplate);
      expect(repository.findOne).toHaveBeenLastCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: IsNull() },
          templateType: TYPE,
          language: 'de',
          isActive: true,
        },
      });
    });

    it('should prefer the form template for the language over the shared one', async () => {
      const languageTemplate = createTemplate({ id: 'lang-tpl' });
      repository.findOne!.mockResolvedValueOnce(languageTemplate);

      const result = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(result).toBe(languageTemplate);
      expect(repository.findOne).toHaveBeenCalledTimes(1);
    });

    it('should fall back to the shared form template when the language has none', async () => {
      const sharedTemplate = createTemplate({ id: 'shared-tpl', language: null });
      repository.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce(sharedTemplate);

      const result = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(result).toBe(sharedTemplate);
      expect(repository.findOne).toHaveBeenLastCalledWith({
        where: {
          organization: { id: ORG_ID },
          form: { id: FORM_ID },
          templateType: TYPE,
          language: IsNull(),
          isActive: true,
        },
      });
    });

    it('should resolve the shared template for an unsupported language', async () => {
      const sharedTemplate = createTemplate({ id: 'shared-tpl', language: null });
      repository.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce(sharedTemplate);

      const result = await service.findActiveTemplate(TYPE, 'fr', ORG_ID, FORM_ID);

      expect(result).toBe(sharedTemplate);
    });

    it('should query only the organization scope without a form', async () => {
      repository.findOne!.mockResolvedValue(null);

      await service.findActiveTemplate(TYPE, 'de', ORG_ID);

      expect(repository.findOne).toHaveBeenCalledTimes(2);
      expect(repository.findOne).toHaveBeenCalledWith({
        where: expect.objectContaining({ form: { id: IsNull() }, language: 'de' }),
      });
      expect(repository.findOne).toHaveBeenLastCalledWith({
        where: expect.objectContaining({ form: { id: IsNull() }, language: IsNull() }),
      });
    });

    it('should serve repeated lookups from the cache', async () => {
      repository.findOne!.mockResolvedValue(createTemplate());

      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(repository.findOne).toHaveBeenCalledTimes(1);
    });

    it('should cache a negative result', async () => {
      repository.findOne!.mockResolvedValue(null);

      const first = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      const second = await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(first).toBeNull();
      expect(second).toBeNull();
      expect(repository.findOne).toHaveBeenCalledTimes(4);
    });

    it('should refetch after the cache expires', async () => {
      jest.useFakeTimers();
      repository.findOne!.mockResolvedValue(createTemplate());

      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      jest.advanceTimersByTime(30_001);
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);

      expect(repository.findOne).toHaveBeenCalledTimes(2);
    });

    it('should not collide across languages, types, forms or organizations', async () => {
      repository.findOne!.mockResolvedValue(createTemplate());

      await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID);
      await service.findActiveTemplate(TYPE, 'en', ORG_ID, FORM_ID);
      await service.findActiveTemplate(
        MailTemplateType.APPOINTMENT_CANCELLED,
        'de',
        ORG_ID,
        FORM_ID,
      );
      await service.findActiveTemplate(TYPE, 'de', ORG_ID, 'form-2');
      await service.findActiveTemplate(TYPE, 'de', 'org-2', FORM_ID);

      expect(repository.findOne).toHaveBeenCalledTimes(5);
    });

    it('should not let the shared row shadow a concrete language row in the cache', async () => {
      const deTemplate = createTemplate({ id: 'de-tpl' });
      const sharedTemplate = createTemplate({ id: 'shared-tpl', language: null });

      repository.findOne!.mockResolvedValueOnce(deTemplate);
      expect(await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID)).toBe(deTemplate);

      repository.findOne!.mockResolvedValueOnce(null).mockResolvedValueOnce(sharedTemplate);
      expect(await service.findActiveTemplate(TYPE, 'en', ORG_ID, FORM_ID)).toBe(sharedTemplate);

      expect(await service.findActiveTemplate(TYPE, 'de', ORG_ID, FORM_ID)).toBe(deTemplate);
    });
  });

  describe('validateTemplate', () => {
    it('should accept the default body', async () => {
      await expect(service.validateTemplate(TYPE, service.getDefaultBody(TYPE))).resolves.toEqual({
        valid: true,
      });
    });

    it('should reject a body with syntax errors', async () => {
      const result = await service.validateTemplate(TYPE, '{% unknowntag %}');

      expect(result.valid).toBe(false);
      expect(result.errors?.[0].message).toBe('tag "unknowntag" not found');
    });

    it('should validate the subject template when provided', async () => {
      const result = await service.validateTemplate(TYPE, '<p>ok</p>', '{% unknowntag %}');

      expect(result.valid).toBe(false);
    });

    it('should skip subject validation when absent', async () => {
      await expect(service.validateTemplate(TYPE, '<p>ok</p>')).resolves.toEqual({ valid: true });
    });
  });

  describe('renderPreview', () => {
    it('should render German translations for de', async () => {
      const result = await service.renderPreview(TYPE, 'de', '<p>{{ translations.heading }}</p>');

      expect(result.html).toBe('<html>rendered</html>');
      expect(result.subject).toBeNull();
    });

    it('should resolve the body in the requested language', async () => {
      const engine = service['templateEngine'];
      const spy = jest.spyOn(engine, 'render');

      await service.renderPreview(TYPE, 'de', '<p>{{ translations.heading }}</p>');
      const [, deVariables] = spy.mock.calls[0];

      await service.renderPreview(TYPE, 'en', '<p>{{ translations.heading }}</p>');
      const [, enVariables] = spy.mock.calls[1];

      expect(deVariables.translations.heading).toBe('Termin gebucht!');
      expect(enVariables.translations.heading).toBe('Appointment Booked!');
    });

    it('should interpolate preview arguments instead of leaking placeholders', async () => {
      const spy = jest.spyOn(service['templateEngine'], 'render');

      await service.renderPreview(TYPE, 'de', '<p>ok</p>');
      const [, variables] = spy.mock.calls[0];

      expect(JSON.stringify(variables.translations)).not.toMatch(/\{[a-zA-Z]+}/);
      expect(variables.translations.greeting).toContain('Alex Müller');
    });

    it('should render the subject template when provided', async () => {
      const result = await service.renderPreview(
        TYPE,
        'de',
        '<p>ok</p>',
        '{{ translations.heading }}',
      );

      expect(result.subject).toBe('Termin gebucht!');
    });

    it('should throw for an unknown type', async () => {
      await expect(
        service.renderPreview('nope' as MailTemplateType, 'de', '<p>ok</p>'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getVariables', () => {
    it('should expose translation and data trees', () => {
      const result = service.getVariables(TYPE);

      expect(result.templateType).toBe(TYPE);
      expect(result.translations.length).toBeGreaterThan(0);
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('should prefix paths with their root', () => {
      const result = service.getVariables(TYPE);

      expect(result.translations.every((node) => node.path.startsWith('translations.'))).toBe(true);
      expect(result.data.every((node) => node.path.startsWith('data.'))).toBe(true);
    });

    it('should recurse into nested objects', () => {
      const details = service
        .getVariables(TYPE)
        .translations.find((node) => node.name === 'details');

      expect(details?.type).toBe('object');
      expect(details?.children?.[0].path).toMatch(/^translations\.details\./);
    });

    it('should describe scalar nodes by their type', () => {
      const heading = service
        .getVariables(TYPE)
        .translations.find((node) => node.name === 'heading');

      expect(heading).toEqual({ name: 'heading', path: 'translations.heading', type: 'string' });
    });
  });

  describe('toVariableNode', () => {
    const toNode = (name: string, node: unknown, path: string): unknown =>
      (
        service as unknown as { toVariableNode: (n: string, v: unknown, p: string) => unknown }
      ).toVariableNode(name, node, path);

    it('should map an array of objects to children', () => {
      expect(toNode('items', [{ label: 'string' }], 'data.items')).toEqual({
        name: 'items',
        path: 'data.items',
        type: 'array',
        children: [{ name: 'label', path: 'data.items.label', type: 'string' }],
      });
    });

    it('should map an array of scalars without children', () => {
      expect(toNode('tags', ['string'], 'data.tags')).toEqual({
        name: 'tags',
        path: 'data.tags',
        type: 'array',
        children: undefined,
      });
    });

    it('should handle an empty array', () => {
      expect(toNode('empty', [], 'data.empty')).toEqual({
        name: 'empty',
        path: 'data.empty',
        type: 'array',
      });
    });
  });
});
