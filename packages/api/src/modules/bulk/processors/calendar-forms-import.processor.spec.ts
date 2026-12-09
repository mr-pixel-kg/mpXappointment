import { BadRequestException } from '@nestjs/common';

import {
  createMockQueryRunner,
  createMockSlugRedirectsService,
  type MockQueryRunner,
} from '../../../test/mocks';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Form } from '../../forms/entities/form.entity';
import { BulkRowStatus } from '../interfaces/bulk.interfaces';
import { CalendarFormsImportProcessor } from './calendar-forms-import.processor';

describe('CalendarFormsImportProcessor', () => {
  let processor: CalendarFormsImportProcessor;
  let queryRunner: MockQueryRunner;

  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;

  beforeEach(() => {
    processor = new CalendarFormsImportProcessor(
      createMockSlugRedirectsService() as unknown as SlugRedirectsService,
    );
    queryRunner = createMockQueryRunner();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validation phase', () => {
    it('should throw when calendar slug is missing', async () => {
      const rows = [{ calendar: '', form: 'my-form' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      await expect(
        processor.process(rows, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when form slug is missing', async () => {
      const rows = [{ calendar: 'my-cal', form: '' }];

      queryRunner.manager.findOne.mockResolvedValue(null);

      await expect(
        processor.process(rows, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw for duplicate calendar+slug pairs in CSV', async () => {
      const rows = [
        { calendar: 'my-cal', form: 'my-form' },
        { calendar: 'my-cal', form: 'my-form' },
      ];

      queryRunner.manager.findOne.mockResolvedValue({ id: 'cal-1' });

      await expect(
        processor.process(rows, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow same form twice with different slugs in CSV', async () => {
      const rows = [
        { calendar: 'my-cal', form: 'my-form', slug: 'personal-1' },
        { calendar: 'my-cal', form: 'my-form', slug: 'personal-2' },
      ];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve({ id: 'cal-1' });
        if (entity === Form) return Promise.resolve({ id: 'form-1' });
        return Promise.resolve(null);
      });

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results).toHaveLength(2);
      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(results[1].status).toBe(BulkRowStatus.CREATED);
    });

    it('should throw when calendar slug not found in organization', async () => {
      const rows = [{ calendar: 'missing-cal', form: 'my-form' }];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(null);
        if (entity === Form) return Promise.resolve({ id: 'form-1' });
        return Promise.resolve(null);
      });

      await expect(
        processor.process(rows, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw when form slug not found in organization', async () => {
      const rows = [{ calendar: 'my-cal', form: 'missing-form' }];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve({ id: 'cal-1' });
        if (entity === Form) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      await expect(
        processor.process(rows, organization, false, false, queryRunner as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('should collect all errors before throwing', async () => {
      const rows = [
        { calendar: '', form: '' },
        { calendar: 'a', form: '' },
      ];

      queryRunner.manager.findOne.mockResolvedValue(null);

      try {
        await processor.process(rows, organization, false, false, queryRunner as never);
        fail('Expected BadRequestException');
      } catch (e) {
        const error = e as BadRequestException;
        const response = error.getResponse() as string[];
        const messages = Array.isArray(response)
          ? response
          : (response as { message: string[] }).message;
        expect(messages.length).toBeGreaterThanOrEqual(2);
      }
    });
  });

  describe('execution phase', () => {
    const calendar = { id: 'cal-1', slug: 'my-cal' };
    const form = { id: 'form-1', slug: 'my-form' };

    it('should create new calendar-form link', async () => {
      const rows = [{ calendar: 'my-cal', form: 'my-form' }];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(queryRunner.manager.save).toHaveBeenCalled();
    });

    it('should skip existing link when upsert=false', async () => {
      const rows = [{ calendar: 'my-cal', form: 'my-form' }];
      const existingCf = {
        id: 'cf-1',
        isActive: true,
        confirmationRequired: false,
        slug: 'my-cal-my-form',
      };

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(existingCf);
        return Promise.resolve(null);
      });

      const results = await processor.process(
        rows,
        organization,
        false,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.SKIPPED);
    });

    it('should update existing link when upsert=true', async () => {
      const rows = [{ calendar: 'my-cal', form: 'my-form', isActive: 'false' }];
      const existingCf = {
        id: 'cf-1',
        isActive: true,
        confirmationRequired: false,
        slug: 'my-cal-my-form',
      };

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(existingCf);
        return Promise.resolve(null);
      });

      const results = await processor.process(
        rows,
        organization,
        true,
        false,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.UPDATED);
      expect(queryRunner.manager.update).toHaveBeenCalledWith(
        CalendarForm,
        'cf-1',
        expect.objectContaining({ isActive: false }),
      );
    });

    it('should use default slug when not provided', async () => {
      const rows = [{ calendar: 'my-cal', form: 'my-form' }];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      await processor.process(rows, organization, false, false, queryRunner as never);

      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        CalendarForm,
        expect.objectContaining({ slug: 'my-cal-my-form' }),
      );
    });

    it('should handle dry-run correctly', async () => {
      const rows = [{ calendar: 'my-cal', form: 'my-form' }];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      const results = await processor.process(
        rows,
        organization,
        false,
        true,
        queryRunner as never,
      );

      expect(results[0].status).toBe(BulkRowStatus.CREATED);
      expect(queryRunner.manager.save).not.toHaveBeenCalled();
    });

    it('should parse boolean strings for isActive and confirmationRequired', async () => {
      const rows = [
        { calendar: 'my-cal', form: 'my-form', isActive: 'true', confirmationRequired: 'true' },
      ];

      queryRunner.manager.findOne.mockImplementation((entity: unknown) => {
        if (entity === Calendar) return Promise.resolve(calendar);
        if (entity === Form) return Promise.resolve(form);
        if (entity === CalendarForm) return Promise.resolve(null);
        return Promise.resolve(null);
      });

      await processor.process(rows, organization, false, false, queryRunner as never);

      expect(queryRunner.manager.create).toHaveBeenCalledWith(
        CalendarForm,
        expect.objectContaining({ isActive: true, confirmationRequired: true }),
      );
    });
  });
});
