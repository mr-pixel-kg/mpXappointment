import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { QueryRunner } from 'typeorm';

import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Form } from '../../forms/entities/form.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { SlugRedirectSegment } from '../../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { BulkRowResult, BulkRowStatus } from '../interfaces/bulk.interfaces';

interface CalendarFormRow {
  calendar: string;
  form: string;
  slug?: string;
  isActive?: string;
  confirmationRequired?: string;
}

@Injectable()
export class CalendarFormsImportProcessor {
  private readonly logger = new Logger(CalendarFormsImportProcessor.name);

  constructor(private readonly slugRedirectsService: SlugRedirectsService) {}

  async process(
    rows: CalendarFormRow[],
    organization: Organization,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: QueryRunner,
  ): Promise<BulkRowResult[]> {
    const results: BulkRowResult[] = [];
    const errors: string[] = [];
    const pairsSeen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      if (!row.calendar?.trim()) {
        errors.push(`Row ${rowNum}: calendar is required`);
        continue;
      }
      if (!row.form?.trim()) {
        errors.push(`Row ${rowNum}: form is required`);
        continue;
      }

      const calendarSlug = row.calendar.trim().toLowerCase();
      const formSlug = row.form.trim().toLowerCase();
      const rowSlug = row.slug?.trim().toLowerCase() || formSlug;
      const pairKey = `${calendarSlug}:${rowSlug}`;

      if (pairsSeen.has(pairKey)) {
        errors.push(
          `Row ${rowNum}: duplicate calendar+slug pair "${calendarSlug}" + "${rowSlug}" in CSV`,
        );
        continue;
      }
      pairsSeen.add(pairKey);

      const calendar = await queryRunner.manager.findOne(Calendar, {
        where: { organization: { id: organization.id }, slug: calendarSlug },
      });
      if (!calendar) {
        errors.push(`Row ${rowNum}: calendar "${calendarSlug}" not found in organization`);
      }

      const form = await queryRunner.manager.findOne(Form, {
        where: { organization: { id: organization.id }, slug: formSlug },
      });
      if (!form) {
        errors.push(`Row ${rowNum}: form "${formSlug}" not found in organization`);
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const calendarSlug = row.calendar.trim().toLowerCase();
      const formSlug = row.form.trim().toLowerCase();
      const identifier = `${calendarSlug}/${formSlug}`;

      const calendar = await queryRunner.manager.findOne(Calendar, {
        where: { organization: { id: organization.id }, slug: calendarSlug },
      });
      const form = await queryRunner.manager.findOne(Form, {
        where: { organization: { id: organization.id }, slug: formSlug },
      });

      if (!calendar || !form) {
        continue;
      }

      const slug = row.slug?.trim().toLowerCase() || `${calendarSlug}-${formSlug}`;

      const existing = await queryRunner.manager.findOne(CalendarForm, {
        where: { calendar: { id: calendar.id }, slug },
      });

      if (dryRun) {
        if (existing && !upsert) {
          results.push({
            row: rowNum,
            status: BulkRowStatus.SKIPPED,
            identifier,
            resourceId: existing.id,
            reason: 'Calendar-form attachment already exists',
          });
        } else {
          results.push({
            row: rowNum,
            status: existing ? BulkRowStatus.UPDATED : BulkRowStatus.CREATED,
            identifier,
            resourceId: existing?.id,
          });
        }
        continue;
      }
      const isActive = row.isActive?.trim()
        ? row.isActive.trim().toLowerCase() === 'true'
        : (existing?.isActive ?? true);
      const confirmationRequired = row.confirmationRequired?.trim()
        ? row.confirmationRequired.trim().toLowerCase() === 'true'
        : (existing?.confirmationRequired ?? false);

      if (existing && upsert) {
        await queryRunner.manager.update(CalendarForm, existing.id, {
          slug,
          isActive,
          confirmationRequired,
        });
        results.push({
          row: rowNum,
          status: BulkRowStatus.UPDATED,
          identifier,
          resourceId: existing.id,
        });
      } else if (existing && !upsert) {
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier,
          resourceId: existing.id,
          reason: 'Calendar-form attachment already exists',
        });
      } else {
        const calendarForm = queryRunner.manager.create(CalendarForm, {
          calendar,
          form,
          slug,
          isActive,
          confirmationRequired,
        });
        const saved = await queryRunner.manager.save(CalendarForm, calendarForm);
        await this.slugRedirectsService.claimSlug(
          {
            segment: SlugRedirectSegment.BOOKING_FORM,
            organizationId: organization.id,
            calendarId: calendar.id,
          },
          slug,
          queryRunner.manager,
        );
        results.push({
          row: rowNum,
          status: BulkRowStatus.CREATED,
          identifier,
          resourceId: saved.id,
        });
      }
    }

    return results;
  }
}
