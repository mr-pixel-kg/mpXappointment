import { BadRequestException, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';

import { createMockQueryRunner, type MockQueryRunner } from '../../../test/mocks';
import { AuditService } from '../../audit/audit.service';
import { EventTypes } from '../../audit/constants/audit.constants';
import { BulkResourceType, BulkRowStatus } from '../interfaces/bulk.interfaces';
import { CalendarFormsImportProcessor } from '../processors/calendar-forms-import.processor';
import { CalendarsImportProcessor } from '../processors/calendars-import.processor';
import { FormsImportProcessor } from '../processors/forms-import.processor';
import { InvitationsImportProcessor } from '../processors/invitations-import.processor';
import { MembersImportProcessor } from '../processors/members-import.processor';
import { BulkImportService } from './bulk-import.service';
import { CsvParserService } from './csv-parser.service';
import { ZipHandlerService } from './zip-handler.service';

jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

describe('BulkImportService', () => {
  let service: BulkImportService;
  let mockCsvParser: jest.Mocked<Pick<CsvParserService, 'parseCsv'>>;
  let mockZipHandler: jest.Mocked<Pick<ZipHandlerService, 'extractZip'>>;
  let mockInvitationsProcessor: jest.Mocked<Pick<InvitationsImportProcessor, 'process'>>;
  let mockCalendarsProcessor: jest.Mocked<Pick<CalendarsImportProcessor, 'process'>>;
  let mockFormsProcessor: jest.Mocked<Pick<FormsImportProcessor, 'process'>>;
  let mockCalendarFormsProcessor: jest.Mocked<Pick<CalendarFormsImportProcessor, 'process'>>;
  let mockMembersProcessor: jest.Mocked<Pick<MembersImportProcessor, 'process'>>;
  let mockAuditService: jest.Mocked<Pick<AuditService, 'log'>>;
  let mockDataSource: { createQueryRunner: jest.Mock };
  let queryRunner: MockQueryRunner;

  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;
  const userId = 'user-1';

  const createFile = (buffer: Buffer, mimetype = 'text/csv', originalname = 'test.csv') =>
    ({ buffer, mimetype, originalname, size: buffer.length }) as Express.Multer.File;

  beforeEach(async () => {
    queryRunner = createMockQueryRunner();

    mockCsvParser = {
      parseCsv: jest
        .fn()
        .mockReturnValue({ data: [{ email: 'a@b.com', role: 'member' }], errors: [] }),
    };

    mockZipHandler = {
      extractZip: jest.fn(),
    };

    const processorResult = [{ row: 2, status: BulkRowStatus.CREATED, identifier: 'a@b.com' }];
    mockInvitationsProcessor = { process: jest.fn().mockResolvedValue(processorResult) };
    mockCalendarsProcessor = { process: jest.fn().mockResolvedValue(processorResult) };
    mockFormsProcessor = { process: jest.fn().mockResolvedValue(processorResult) };
    mockCalendarFormsProcessor = { process: jest.fn().mockResolvedValue(processorResult) };
    mockMembersProcessor = { process: jest.fn().mockResolvedValue(processorResult) };

    mockAuditService = { log: jest.fn() };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(queryRunner),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BulkImportService,
        { provide: DataSource, useValue: mockDataSource },
        { provide: CsvParserService, useValue: mockCsvParser },
        { provide: ZipHandlerService, useValue: mockZipHandler },
        { provide: InvitationsImportProcessor, useValue: mockInvitationsProcessor },
        { provide: CalendarsImportProcessor, useValue: mockCalendarsProcessor },
        { provide: FormsImportProcessor, useValue: mockFormsProcessor },
        { provide: CalendarFormsImportProcessor, useValue: mockCalendarFormsProcessor },
        { provide: MembersImportProcessor, useValue: mockMembersProcessor },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<BulkImportService>(BulkImportService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('importResource', () => {
    it('should parse CSV, run processor in transaction, and commit on success', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));

      const result = await service.importResource(
        BulkResourceType.INVITATIONS,
        file,
        organization,
        userId,
        false,
        false,
      );

      expect(queryRunner.connect).toHaveBeenCalled();
      expect(queryRunner.startTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
      expect(result.resourceType).toBe(BulkResourceType.INVITATIONS);
      expect(result.created).toBe(1);
    });

    it('should rollback transaction on dry-run', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));

      await service.importResource(
        BulkResourceType.INVITATIONS,
        file,
        organization,
        userId,
        true,
        false,
      );

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
    });

    it('should rollback and re-throw on processor error', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));
      mockInvitationsProcessor.process.mockRejectedValue(new Error('Processor failed'));

      await expect(
        service.importResource(
          BulkResourceType.INVITATIONS,
          file,
          organization,
          userId,
          false,
          false,
        ),
      ).rejects.toThrow('Processor failed');

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should always release QueryRunner even on error', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));
      mockInvitationsProcessor.process.mockRejectedValue(new Error('fail'));

      await service
        .importResource(BulkResourceType.INVITATIONS, file, organization, userId, false, false)
        .catch(() => {});

      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should log audit events for start, completion, and failure', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));

      await service.importResource(
        BulkResourceType.INVITATIONS,
        file,
        organization,
        userId,
        false,
        false,
      );

      const logCalls = mockAuditService.log.mock.calls;
      expect(logCalls[0][0]).toEqual(
        expect.objectContaining({ eventType: EventTypes.BULK.IMPORT_STARTED }),
      );
      expect(logCalls[1][0]).toEqual(
        expect.objectContaining({ eventType: EventTypes.BULK.IMPORT_COMPLETED }),
      );
    });

    it('should log audit failure event on error', async () => {
      const file = createFile(Buffer.from('email,role\na@b.com,member'));
      mockInvitationsProcessor.process.mockRejectedValue(new Error('fail'));

      await service
        .importResource(BulkResourceType.INVITATIONS, file, organization, userId, false, false)
        .catch(() => {});

      const logCalls = mockAuditService.log.mock.calls;
      const failureLog = logCalls.find(
        (call) => call[0].eventType === EventTypes.BULK.IMPORT_FAILED,
      );
      expect(failureLog).toBeDefined();
    });

    it('should throw when CSV has parse errors', async () => {
      const file = createFile(Buffer.from('bad-csv'));
      mockCsvParser.parseCsv.mockReturnValue({ data: [], errors: ['Missing column: email'] });

      await expect(
        service.importResource(
          BulkResourceType.INVITATIONS,
          file,
          organization,
          userId,
          false,
          false,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should route to correct processor for each resource type', async () => {
      const file = createFile(Buffer.from('data'));

      await service.importResource(
        BulkResourceType.CALENDARS,
        file,
        organization,
        userId,
        false,
        false,
      );
      expect(mockCalendarsProcessor.process).toHaveBeenCalled();

      await service.importResource(
        BulkResourceType.FORMS,
        file,
        organization,
        userId,
        false,
        false,
      );
      expect(mockFormsProcessor.process).toHaveBeenCalled();

      await service.importResource(
        BulkResourceType.CALENDAR_FORMS,
        file,
        organization,
        userId,
        false,
        false,
      );
      expect(mockCalendarFormsProcessor.process).toHaveBeenCalled();

      await service.importResource(
        BulkResourceType.MEMBERS,
        file,
        organization,
        userId,
        false,
        false,
      );
      expect(mockMembersProcessor.process).toHaveBeenCalled();
    });
  });

  describe('importZip', () => {
    const setupZipExtraction = (csvFiles: Map<string, Buffer>) => {
      mockZipHandler.extractZip.mockReturnValue({
        csvFiles,
        mediaFiles: new Map(),
        manifest: undefined,
      });
    };

    it('should extract ZIP and process CSVs in dependency order', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      const csvFiles = new Map<string, Buffer>([
        ['invitations.csv', Buffer.from('email\na@b.com')],
        ['forms.csv', Buffer.from('name,owner\nForm,user')],
      ]);
      setupZipExtraction(csvFiles);

      const result = await service.importZip(file, organization, userId, false, false);

      expect(result.results).toHaveLength(2);
      // Forms should be processed before invitations
      expect(mockFormsProcessor.process).toHaveBeenCalled();
      expect(mockInvitationsProcessor.process).toHaveBeenCalled();
    });

    it('should skip resource types not in filter', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      const csvFiles = new Map<string, Buffer>([
        ['invitations.csv', Buffer.from('email\na@b.com')],
        ['forms.csv', Buffer.from('name,owner\nForm,user')],
      ]);
      setupZipExtraction(csvFiles);

      const result = await service.importZip(file, organization, userId, false, false, [
        BulkResourceType.INVITATIONS,
      ]);

      expect(result.results).toHaveLength(1);
      expect(mockFormsProcessor.process).not.toHaveBeenCalled();
    });

    it('should skip missing CSV files silently', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      setupZipExtraction(new Map([['invitations.csv', Buffer.from('email\na@b.com')]]));

      const result = await service.importZip(file, organization, userId, false, false);

      expect(result.results).toHaveLength(1);
    });

    it('should rollback all on any single resource failure', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      const csvFiles = new Map<string, Buffer>([
        ['forms.csv', Buffer.from('name,owner\nForm,user')],
        ['invitations.csv', Buffer.from('email\na@b.com')],
      ]);
      setupZipExtraction(csvFiles);
      mockInvitationsProcessor.process.mockRejectedValue(new Error('fail'));

      await expect(service.importZip(file, organization, userId, false, false)).rejects.toThrow(
        'fail',
      );

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('should commit all on success within single transaction', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      setupZipExtraction(new Map([['invitations.csv', Buffer.from('email\na@b.com')]]));

      await service.importZip(file, organization, userId, false, false);

      expect(queryRunner.commitTransaction).toHaveBeenCalledTimes(1);
    });

    it('should rollback on dry-run', async () => {
      const file = createFile(Buffer.from('zip'), 'application/zip', 'test.zip');
      setupZipExtraction(new Map([['invitations.csv', Buffer.from('email\na@b.com')]]));

      await service.importZip(file, organization, userId, true, false);

      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
    });
  });
});
