import { createMockI18nService } from '../../../test/mocks/i18n.mock';
import { MailTemplateType } from '../../mail-templates/enums/mail-template-type.enum';
import { SUPPORTED_TEMPLATE_LANGUAGES } from '../template-engine/template-engine.constants';
import { TemplateEngineService } from '../template-engine/template-engine.service';
import { templateConfig as cancelledConfig } from './AppointmentCancelledEmail';
import { templateConfig as confirmedConfig } from './AppointmentConfirmedEmail';
import { templateConfig as createdConfig } from './AppointmentCreatedEmail';
import { templateConfig as ownerConfig } from './AppointmentOwnerNotificationEmail';
import type { TemplateConfig } from '../interfaces/template-config.interface';

const CONFIGS: TemplateConfig[] = [createdConfig, confirmedConfig, cancelledConfig, ownerConfig];

const CONFIG_BY_TYPE: Record<MailTemplateType, TemplateConfig> = {
  [MailTemplateType.APPOINTMENT_CREATED]: createdConfig,
  [MailTemplateType.APPOINTMENT_CONFIRMED]: confirmedConfig,
  [MailTemplateType.APPOINTMENT_CANCELLED]: cancelledConfig,
  [MailTemplateType.APPOINTMENT_OWNER_NOTIFICATION]: ownerConfig,
};

const i18n = createMockI18nService();

const resolvePreviewTranslations = (
  config: TemplateConfig,
  language: string,
): Record<string, unknown> => {
  const args = { ...config.previewArgs, appName: 'Test App', year: 2026 };

  const resolve = (key: string, extra?: Record<string, unknown>): unknown =>
    i18n.t(key, { lang: language, args: { ...args, ...extra } });

  const footer = resolve('mail.footer') as Record<string, unknown>;

  if (config.buildPreviewTranslations) {
    return config.buildPreviewTranslations(resolve, footer);
  }

  const {
    subject: _subject,
    subjectPending: _subjectPending,
    ...rest
  } = resolve(config.i18nKey) as Record<string, unknown>;

  return { ...rest, footer };
};

describe('template configs', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('registry', () => {
    it('should provide a config for every mail template type', () => {
      for (const type of Object.values(MailTemplateType)) {
        expect(CONFIG_BY_TYPE[type]).toBeDefined();
      }
    });

    it('should register each config under its own type', () => {
      for (const [type, config] of Object.entries(CONFIG_BY_TYPE)) {
        expect(config.type).toBe(type);
      }
    });

    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should expose the required config surface for %s', (_type, config) => {
      expect(config.i18nKey).toMatch(/^mail\./);
      expect(config.defaultBody.length).toBeGreaterThan(0);
      expect(config.variables.translations).toBeDefined();
      expect(config.variables.data).toBeDefined();
      expect(config.previewArgs).toBeDefined();
      expect(config.previewData).toBeDefined();
    });
  });

  describe('buildVariables', () => {
    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should remove footer from translations for %s', (_type, config) => {
      const result = config.buildVariables({ heading: 'Hi', footer: { legal: 'x' } }, {});

      expect(result.translations).not.toHaveProperty('footer');
      expect(result.translations.heading).toBe('Hi');
    });

    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should not mutate its input for %s', (_type, config) => {
      const translations = { heading: 'Hi', footer: { legal: 'x' } };

      config.buildVariables(translations, {});

      expect(translations).toHaveProperty('footer');
    });

    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should pass data through untouched for %s', (_type, config) => {
      const data = { calendarName: 'Main' };

      expect(config.buildVariables({}, data).data).toEqual(data);
    });
  });

  describe('preview translations', () => {
    it.each(
      CONFIGS.flatMap((config) =>
        SUPPORTED_TEMPLATE_LANGUAGES.map((language) => [config.type, language, config] as const),
      ),
    )('should resolve every placeholder for %s in %s', (_type, language, config) => {
      const translations = resolvePreviewTranslations(config, language);

      expect(JSON.stringify(translations)).not.toMatch(/\{[a-zA-Z]+}/);
    });

    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should omit subject keys from the rendered translations for %s', (_type, config) => {
      const translations = resolvePreviewTranslations(config, 'de');

      expect(translations).not.toHaveProperty('subject');
      expect(translations).not.toHaveProperty('subjectPending');
    });

    it.each(
      CONFIGS.map((config) => [config.type, config] as const),
    )('should include the footer for %s', (_type, config) => {
      expect(resolvePreviewTranslations(config, 'de').footer).toBeDefined();
    });

    it('should resolve German and English to different text', () => {
      const de = resolvePreviewTranslations(createdConfig, 'de');
      const en = resolvePreviewTranslations(createdConfig, 'en');

      expect(de.heading).toBe('Termin gebucht!');
      expect(en.heading).toBe('Appointment Booked!');
    });

    it('should select the event subtree for the owner notification', () => {
      const translations = resolvePreviewTranslations(ownerConfig, 'de');

      expect(translations).not.toHaveProperty('created');
      expect(translations).not.toHaveProperty('confirmed');
      expect(translations).not.toHaveProperty('cancelled');
      expect(typeof translations.heading).toBe('string');
    });
  });

  describe('defaultBody', () => {
    let engine: TemplateEngineService;

    beforeEach(() => {
      engine = new TemplateEngineService();
    });

    it.each(
      CONFIGS.flatMap((config) =>
        SUPPORTED_TEMPLATE_LANGUAGES.map((language) => [config.type, language, config] as const),
      ),
    )('should render without errors for %s in %s', async (_type, language, config) => {
      const variables = config.buildVariables(
        resolvePreviewTranslations(config, language),
        config.previewData,
      );

      await expect(engine.validateWithRender(config.defaultBody, variables)).resolves.toEqual({
        valid: true,
      });
    });

    it.each(
      CONFIGS.flatMap((config) =>
        SUPPORTED_TEMPLATE_LANGUAGES.map((language) => [config.type, language, config] as const),
      ),
    )('should leave no unresolved placeholders for %s in %s', async (_type, language, config) => {
      const variables = config.buildVariables(
        resolvePreviewTranslations(config, language),
        config.previewData,
      );

      const html = await engine.render(config.defaultBody, variables);

      expect(html).not.toContain('{{');
      expect(html).not.toMatch(/\{[a-zA-Z]+}/);
    });

    it('should render German copy into the body', async () => {
      const variables = createdConfig.buildVariables(
        resolvePreviewTranslations(createdConfig, 'de'),
        createdConfig.previewData,
      );

      const html = await engine.render(createdConfig.defaultBody, variables);

      expect(html).toContain('Termin gebucht!');
      expect(html).not.toContain('Appointment Booked!');
    });

    it('should only reference variables declared in the schema', () => {
      for (const config of CONFIGS) {
        const declared = new Set<string>();
        const collect = (schema: Record<string, unknown>, prefix: string): void => {
          for (const [key, node] of Object.entries(schema)) {
            declared.add(`${prefix}.${key}`);
            if (node && typeof node === 'object' && !Array.isArray(node)) {
              collect(node as Record<string, unknown>, `${prefix}.${key}`);
            }
          }
        };
        collect(config.variables.translations, 'translations');
        collect(config.variables.data, 'data');

        const referenced = [
          ...config.defaultBody.matchAll(/\b((?:translations|data)\.[\w.]+)/g),
        ].map((match) => match[1]);

        expect(referenced.length).toBeGreaterThan(0);
        for (const path of referenced) {
          expect(declared).toContain(path);
        }
      }
    });
  });
});
