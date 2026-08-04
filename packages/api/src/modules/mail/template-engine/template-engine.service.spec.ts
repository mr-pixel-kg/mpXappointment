import { Test, type TestingModule } from '@nestjs/testing';

import { MAX_TEMPLATE_SIZE } from './template-engine.constants';
import { TemplateEngineService } from './template-engine.service';
import type { TemplateVariables } from '../interfaces/template-config.interface';

const buildVariables = (
  translations: Record<string, unknown> = {},
  data: Record<string, unknown> = {},
): TemplateVariables => ({ translations, data }) as unknown as TemplateVariables;

describe('TemplateEngineService', () => {
  let service: TemplateEngineService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TemplateEngineService],
    }).compile();

    service = module.get<TemplateEngineService>(TemplateEngineService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('render', () => {
    it('should interpolate translations and data', async () => {
      const result = await service.render(
        '<p>{{ translations.greeting }} {{ data.name }}</p>',
        buildVariables({ greeting: 'Hallo' }, { name: 'Alex' }),
      );

      expect(result).toBe('<p>Hallo Alex</p>');
    });

    it('should resolve nested paths', async () => {
      const result = await service.render(
        '<p>{{ translations.details.dateLabel }}</p>',
        buildVariables({ details: { dateLabel: 'Datum' } }),
      );

      expect(result).toBe('<p>Datum</p>');
    });

    it('should render conditional blocks', async () => {
      const template = '{% if data.reason %}<p>{{ data.reason }}</p>{% endif %}';

      await expect(service.render(template, buildVariables({}, { reason: 'Sick' }))).resolves.toBe(
        '<p>Sick</p>',
      );
      await expect(service.render(template, buildVariables({}, {}))).resolves.toBe('');
    });

    it('should discard script tags', async () => {
      const result = await service.render('<p>safe</p><script>alert(1)</script>', buildVariables());

      expect(result).toBe('<p>safe</p>');
    });

    it('should discard style and iframe tags', async () => {
      const result = await service.render(
        '<style>p{color:red}</style><iframe src="https://evil.com"></iframe><p>safe</p>',
        buildVariables(),
      );

      expect(result).toBe('<p>safe</p>');
    });

    it('should strip event handler attributes but keep the element', async () => {
      const result = await service.render(
        '<p onclick="steal()">text</p><img src="https://a.de/x.png" onerror="steal()" />',
        buildVariables(),
      );

      expect(result).not.toContain('onclick');
      expect(result).not.toContain('onerror');
      expect(result).toContain('<p>text</p>');
      expect(result).toContain('src="https://a.de/x.png"');
    });

    it('should strip javascript hrefs', async () => {
      const result = await service.render(
        '<a href="javascript:alert(1)">link</a>',
        buildVariables(),
      );

      expect(result).toBe('<a>link</a>');
    });

    it('should strip protocol relative hrefs', async () => {
      const result = await service.render('<a href="//evil.com">link</a>', buildVariables());

      expect(result).toBe('<a>link</a>');
    });

    it('should preserve allowed schemes', async () => {
      const result = await service.render(
        '<a href="https://a.de">s</a><a href="http://b.de">p</a><a href="mailto:a@b.de">m</a>',
        buildVariables(),
      );

      expect(result).toContain('href="https://a.de"');
      expect(result).toContain('href="http://b.de"');
      expect(result).toContain('href="mailto:a@b.de"');
    });

    it('should escape html injected through variables', async () => {
      const result = await service.render(
        '<p>{{ data.name }}</p>',
        buildVariables({}, { name: '<script>alert(1)</script>' }),
      );

      expect(result).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
    });

    it('should not expose prototype properties', async () => {
      const result = await service.render(
        '<p>{{ data.constructor }}{{ data.toString }}</p>',
        buildVariables({}, {}),
      );

      expect(result).toBe('<p></p>');
    });

    it('should render unknown variables as empty', async () => {
      const result = await service.render('<p>[{{ data.missing }}]</p>', buildVariables());

      expect(result).toBe('<p>[]</p>');
    });

    it('should throw on unknown filters', async () => {
      await expect(
        service.render('<p>{{ data.name | nosuchfilter }}</p>', buildVariables()),
      ).rejects.toThrow(/undefined filter: nosuchfilter/);
    });

    it('should accept a template at the maximum size', async () => {
      const body = `<p>${'x'.repeat(MAX_TEMPLATE_SIZE - 7)}</p>`;

      expect(body).toHaveLength(MAX_TEMPLATE_SIZE);
      await expect(service.render(body, buildVariables())).resolves.toContain('xxx');
    });

    it('should reject a template above the maximum size', async () => {
      await expect(
        service.render('x'.repeat(MAX_TEMPLATE_SIZE + 1), buildVariables()),
      ).rejects.toThrow(`Template exceeds the maximum size of ${MAX_TEMPLATE_SIZE} characters`);
    });
  });

  describe('renderSubject', () => {
    it('should interpolate variables', async () => {
      const result = await service.renderSubject(
        '{{ translations.subject }} - {{ data.calendarName }}',
        buildVariables({ subject: 'Termin' }, { calendarName: 'Main' }),
      );

      expect(result).toBe('Termin - Main');
    });

    it('should collapse whitespace and trim', async () => {
      const result = await service.renderSubject('  Neuer \n\t  Termin  ', buildVariables());

      expect(result).toBe('Neuer Termin');
    });

    it('should not sanitize html', async () => {
      const result = await service.renderSubject('<script>x</script>', buildVariables());

      expect(result).toBe('<script>x</script>');
    });

    it('should not enforce the template size limit', async () => {
      const result = await service.renderSubject(
        'x'.repeat(MAX_TEMPLATE_SIZE + 1),
        buildVariables(),
      );

      expect(result).toHaveLength(MAX_TEMPLATE_SIZE + 1);
    });
  });

  describe('validate', () => {
    it('should accept a valid template', () => {
      expect(service.validate('<p>{{ translations.heading }}</p>')).toEqual({ valid: true });
    });

    it('should reject a malformed expression with a position', () => {
      const result = service.validate('<p>{% if %}</p>');

      expect(result.valid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors?.[0].line).toBe(1);
      expect(result.errors?.[0].column).toBe(9);
    });

    it('should report the line of an unknown tag', () => {
      const result = service.validate('<p>ok</p>\n{% unknowntag %}');

      expect(result.errors?.[0]).toEqual({
        message: 'tag "unknowntag" not found',
        line: 2,
        column: 1,
      });
    });

    it('should strip the trailing position suffix from the message', () => {
      const result = service.validate('{% unknowntag %}');

      expect(result.errors?.[0].message).not.toMatch(/line:\d+/);
      expect(result.errors?.[0].message).not.toMatch(/col:\d+/);
    });

    it('should reject an oversized template without a position', () => {
      const result = service.validate('x'.repeat(MAX_TEMPLATE_SIZE + 1));

      expect(result.errors?.[0]).toEqual({
        message: `Template exceeds the maximum size of ${MAX_TEMPLATE_SIZE} characters`,
        line: undefined,
        column: undefined,
      });
    });

    it('should not evaluate the template', () => {
      expect(service.validate('<p>{{ data.missing.deeply.nested }}</p>')).toEqual({ valid: true });
    });

    it('should reject unknown filters at parse time', () => {
      const result = service.validate('<p>{{ data.name | nosuchfilter }}</p>');

      expect(result.valid).toBe(false);
      expect(result.errors?.[0].message).toBe('undefined filter: nosuchfilter');
    });
  });

  describe('validateWithRender', () => {
    it('should accept a template that parses and renders', async () => {
      await expect(
        service.validateWithRender(
          '<p>{{ translations.heading }}</p>',
          buildVariables({ heading: 'Hi' }),
        ),
      ).resolves.toEqual({ valid: true });
    });

    it('should return the parse error without rendering', async () => {
      const result = await service.validateWithRender('{% unknowntag %}', buildVariables());

      expect(result.valid).toBe(false);
      expect(result.errors?.[0].message).toBe('tag "unknowntag" not found');
    });

    it('should accept templates whose variables are absent from the sample data', async () => {
      await expect(
        service.validateWithRender('<p>{{ data.missing.deeply.nested }}</p>', buildVariables()),
      ).resolves.toEqual({ valid: true });
    });

    it('should block file includes', async () => {
      const result = await service.validateWithRender('{% include "other" %}', buildVariables());

      expect(result.valid).toBe(false);
      expect(result.errors?.[0].message).toContain('Failed to lookup');
    });

    it('should reject an oversized template', async () => {
      const result = await service.validateWithRender(
        'x'.repeat(MAX_TEMPLATE_SIZE + 1),
        buildVariables(),
      );

      expect(result.valid).toBe(false);
      expect(result.errors?.[0].message).toContain('exceeds the maximum size');
    });
  });
});
