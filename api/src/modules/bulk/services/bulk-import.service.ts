import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { Organization } from '../../organizations/entities/organization.entity';
import { BULK_CSV_FILENAMES } from '../constants/bulk.constants';
import {
  BulkImportResponse,
  BulkImportResult,
  BulkResourceType,
  BulkRowStatus,
  CALENDAR_CSV_COLUMNS,
  CALENDAR_FORM_CSV_COLUMNS,
  FORM_CSV_COLUMNS,
  INVITATION_CSV_COLUMNS,
  MEMBER_CSV_COLUMNS,
} from '../interfaces/bulk.interfaces';
import { CalendarFormsImportProcessor } from '../processors/calendar-forms-import.processor';
import { CalendarsImportProcessor } from '../processors/calendars-import.processor';
import { FormsImportProcessor } from '../processors/forms-import.processor';
import { InvitationsImportProcessor } from '../processors/invitations-import.processor';
import { MembersImportProcessor } from '../processors/members-import.processor';
import { CsvParserService } from './csv-parser.service';
import { ZipHandlerService } from './zip-handler.service';

@Injectable()
export class BulkImportService {
  private readonly logger = new Logger(BulkImportService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly csvParserService: CsvParserService,
    private readonly zipHandlerService: ZipHandlerService,
    private readonly invitationsProcessor: InvitationsImportProcessor,
    private readonly calendarsProcessor: CalendarsImportProcessor,
    private readonly formsProcessor: FormsImportProcessor,
    private readonly calendarFormsProcessor: CalendarFormsImportProcessor,
    private readonly membersProcessor: MembersImportProcessor,
    private readonly auditService: AuditService,
  ) {}

  async importResource(
    resourceType: BulkResourceType,
    file: Express.Multer.File,
    organization: Organization,
    userId: string,
    dryRun: boolean,
    upsert: boolean,
  ): Promise<BulkImportResult> {
    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BULK.IMPORT_STARTED,
      resourceType: 'bulk',
      resourceId: organization.id,
      status: AuditStatus.SUCCESS,
      metadata: { resourceType, dryRun, upsert, fileName: file.originalname },
    });

    const csvBuffer = file.buffer;
    const columns = this.getRequiredColumns(resourceType);
    const { data, errors } = this.csvParserService.parseCsv(csvBuffer, columns);

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const results = await this.processResource(
        resourceType,
        data,
        organization,
        userId,
        upsert,
        dryRun,
        queryRunner,
      );

      if (dryRun) {
        await queryRunner.rollbackTransaction();
      } else {
        await queryRunner.commitTransaction();
      }

      const importResult = this.buildResult(resourceType, data.length, dryRun, results);

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.BULK.IMPORT_COMPLETED,
        resourceType: 'bulk',
        resourceId: organization.id,
        status: AuditStatus.SUCCESS,
        metadata: {
          resourceType,
          dryRun,
          total: importResult.total,
          created: importResult.created,
          updated: importResult.updated,
          skipped: importResult.skipped,
          failed: importResult.failed,
        },
      });

      return importResult;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.BULK.IMPORT_FAILED,
        resourceType: 'bulk',
        resourceId: organization.id,
        status: AuditStatus.FAILURE,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        metadata: { resourceType, dryRun },
      });

      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async importZip(
    file: Express.Multer.File,
    organization: Organization,
    userId: string,
    dryRun: boolean,
    upsert: boolean,
    resourceTypes?: BulkResourceType[],
  ): Promise<BulkImportResponse> {
    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BULK.IMPORT_STARTED,
      resourceType: 'bulk',
      resourceId: organization.id,
      status: AuditStatus.SUCCESS,
      metadata: { format: 'zip', dryRun, upsert, fileName: file.originalname, resourceTypes },
    });

    const extracted = this.zipHandlerService.extractZip(file.buffer);
    const allResults: BulkImportResult[] = [];
    const mediaFiles = extracted.mediaFiles.size > 0 ? extracted.mediaFiles : undefined;

    const processOrder: { type: BulkResourceType; filename: string }[] = [
      { type: BulkResourceType.FORMS, filename: BULK_CSV_FILENAMES.forms },
      { type: BulkResourceType.CALENDARS, filename: BULK_CSV_FILENAMES.calendars },
      { type: BulkResourceType.CALENDAR_FORMS, filename: BULK_CSV_FILENAMES.calendarForms },
      { type: BulkResourceType.INVITATIONS, filename: BULK_CSV_FILENAMES.invitations },
      { type: BulkResourceType.MEMBERS, filename: BULK_CSV_FILENAMES.members },
    ];

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      for (const { type, filename } of processOrder) {
        if (resourceTypes && !resourceTypes.includes(type)) continue;
        const csvBuffer = extracted.csvFiles.get(filename);
        if (!csvBuffer) continue;

        const columns = this.getRequiredColumns(type);
        const { data, errors } = this.csvParserService.parseCsv(csvBuffer, columns);

        if (errors.length > 0) {
          throw new BadRequestException({ resourceType: type, errors });
        }

        const results = await this.processResource(
          type,
          data,
          organization,
          userId,
          upsert,
          dryRun,
          queryRunner,
          mediaFiles,
        );

        allResults.push(this.buildResult(type, data.length, dryRun, results));
      }

      if (dryRun) {
        await queryRunner.rollbackTransaction();
      } else {
        await queryRunner.commitTransaction();
      }

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.BULK.IMPORT_COMPLETED,
        resourceType: 'bulk',
        resourceId: organization.id,
        status: AuditStatus.SUCCESS,
        metadata: {
          format: 'zip',
          dryRun,
          resourceTypes: allResults.map((r) => r.resourceType),
          total: allResults.reduce((sum, r) => sum + r.total, 0),
          created: allResults.reduce((sum, r) => sum + r.created, 0),
          updated: allResults.reduce((sum, r) => sum + r.updated, 0),
          skipped: allResults.reduce((sum, r) => sum + r.skipped, 0),
          failed: allResults.reduce((sum, r) => sum + r.failed, 0),
        },
      });

      return { results: allResults, manifest: extracted.manifest };
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.BULK.IMPORT_FAILED,
        resourceType: 'bulk',
        resourceId: organization.id,
        status: AuditStatus.FAILURE,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        metadata: { format: 'zip', dryRun },
      });

      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async processResource(
    resourceType: BulkResourceType,
    data: Record<string, string>[],
    organization: Organization,
    userId: string,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: ReturnType<DataSource['createQueryRunner']>,
    mediaFiles?: Map<string, Buffer>,
  ) {
    switch (resourceType) {
      case BulkResourceType.INVITATIONS:
        return this.invitationsProcessor.process(
          data as never,
          organization,
          userId,
          upsert,
          dryRun,
          queryRunner,
        );
      case BulkResourceType.CALENDARS:
        return this.calendarsProcessor.process(
          data as never,
          organization,
          upsert,
          dryRun,
          queryRunner,
          mediaFiles,
        );
      case BulkResourceType.FORMS:
        return this.formsProcessor.process(
          data as never,
          organization,
          upsert,
          dryRun,
          queryRunner,
        );
      case BulkResourceType.CALENDAR_FORMS:
        return this.calendarFormsProcessor.process(
          data as never,
          organization,
          upsert,
          dryRun,
          queryRunner,
        );
      case BulkResourceType.MEMBERS:
        return this.membersProcessor.process(
          data as never,
          organization,
          userId,
          upsert,
          dryRun,
          queryRunner,
        );
      default:
        throw new BadRequestException(`Unsupported resource type: ${String(resourceType)}`);
    }
  }

  private getCsvFilename(type: BulkResourceType): string {
    const map: Record<BulkResourceType, string> = {
      [BulkResourceType.INVITATIONS]: BULK_CSV_FILENAMES.invitations,
      [BulkResourceType.CALENDARS]: BULK_CSV_FILENAMES.calendars,
      [BulkResourceType.FORMS]: BULK_CSV_FILENAMES.forms,
      [BulkResourceType.CALENDAR_FORMS]: BULK_CSV_FILENAMES.calendarForms,
      [BulkResourceType.MEMBERS]: BULK_CSV_FILENAMES.members,
    };
    return map[type];
  }

  private getRequiredColumns(type: BulkResourceType): readonly string[] {
    const map: Record<BulkResourceType, readonly string[]> = {
      [BulkResourceType.INVITATIONS]: INVITATION_CSV_COLUMNS.required,
      [BulkResourceType.CALENDARS]: CALENDAR_CSV_COLUMNS.required,
      [BulkResourceType.FORMS]: FORM_CSV_COLUMNS.required,
      [BulkResourceType.CALENDAR_FORMS]: CALENDAR_FORM_CSV_COLUMNS.required,
      [BulkResourceType.MEMBERS]: MEMBER_CSV_COLUMNS.required,
    };
    return map[type];
  }

  private buildResult(
    resourceType: BulkResourceType,
    total: number,
    dryRun: boolean,
    results: { status: BulkRowStatus }[],
  ): BulkImportResult {
    return {
      resourceType,
      total,
      created: results.filter((r) => r.status === BulkRowStatus.CREATED).length,
      updated: results.filter((r) => r.status === BulkRowStatus.UPDATED).length,
      skipped: results.filter((r) => r.status === BulkRowStatus.SKIPPED).length,
      failed: results.filter((r) => r.status === BulkRowStatus.FAILED).length,
      dryRun,
      results: results as BulkImportResult['results'],
    };
  }
}
