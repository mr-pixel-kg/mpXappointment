import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import {
  createMockRepository,
  type MockRepository,
  createMockQueryBuilder,
} from '../../../test/mocks';
import { AuditService } from '../../audit/audit.service';
import { EventTypes } from '../../audit/constants/audit.constants';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Form } from '../../forms/entities/form.entity';
import { OrganizationInvitation } from '../../invitations/entities/organization-invitation.entity';
import { Membership } from '../../memberships/entities/membership.entity';
import { StorageService } from '../../../storage/storage.service';
import { BulkExportService } from './bulk-export.service';
import { CsvParserService } from './csv-parser.service';
import { ZipHandlerService } from './zip-handler.service';

jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);

describe('BulkExportService', () => {
  let service: BulkExportService;
  let mockInvitationRepo: MockRepository<OrganizationInvitation>;
  let mockCalendarRepo: MockRepository<Calendar>;
  let mockFormRepo: MockRepository<Form>;
  let mockCalendarFormRepo: MockRepository<CalendarForm>;
  let mockMembershipRepo: MockRepository<Membership>;
  let mockCsvParser: jest.Mocked<Pick<CsvParserService, 'generateCsv'>>;
  let mockZipHandler: jest.Mocked<Pick<ZipHandlerService, 'createZip'>>;
  let mockStorageService: jest.Mocked<Pick<StorageService, 'download'>>;
  let mockAuditService: jest.Mocked<Pick<AuditService, 'log'>>;

  const organization = {
    id: 'org-1',
    name: 'Test Org',
    slug: 'test-org',
  } as never;
  const userId = 'user-1';

  beforeEach(async () => {
    mockInvitationRepo = createMockRepository<OrganizationInvitation>();
    mockCalendarRepo = createMockRepository<Calendar>();
    mockFormRepo = createMockRepository<Form>();
    mockCalendarFormRepo = createMockRepository<CalendarForm>();
    mockMembershipRepo = createMockRepository<Membership>();

    mockCsvParser = {
      generateCsv: jest.fn().mockReturnValue('\uFEFF"email","role"\n"a@b.com","member"'),
    };

    mockZipHandler = {
      createZip: jest.fn().mockReturnValue(Buffer.from('fake-zip')),
    };

    mockStorageService = {
      download: jest.fn(),
    };

    mockAuditService = { log: jest.fn() };

    // Default empty responses
    mockInvitationRepo.find!.mockResolvedValue([]);
    mockCalendarRepo.find!.mockResolvedValue([]);
    mockFormRepo.find!.mockResolvedValue([]);
    mockMembershipRepo.find!.mockResolvedValue([]);

    const mockQb = createMockQueryBuilder<CalendarForm>();
    mockQb.getMany!.mockResolvedValue([]);
    mockCalendarFormRepo.createQueryBuilder!.mockReturnValue(mockQb as never);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BulkExportService,
        { provide: getRepositoryToken(OrganizationInvitation), useValue: mockInvitationRepo },
        { provide: getRepositoryToken(Calendar), useValue: mockCalendarRepo },
        { provide: getRepositoryToken(Form), useValue: mockFormRepo },
        { provide: getRepositoryToken(CalendarForm), useValue: mockCalendarFormRepo },
        { provide: getRepositoryToken(Membership), useValue: mockMembershipRepo },
        { provide: CsvParserService, useValue: mockCsvParser },
        { provide: ZipHandlerService, useValue: mockZipHandler },
        { provide: StorageService, useValue: mockStorageService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<BulkExportService>(BulkExportService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('export', () => {
    it('should export all resources when none specifically selected', async () => {
      const result = await service.export(organization, {}, userId);

      expect(mockInvitationRepo.find).toHaveBeenCalled();
      expect(mockCalendarRepo.find).toHaveBeenCalled();
      expect(mockFormRepo.find).toHaveBeenCalled();
      expect(mockMembershipRepo.find).toHaveBeenCalled();
      // Multiple CSVs -> ZIP
      expect(result.contentType).toBe('application/zip');
    });

    it('should export only selected resources', async () => {
      const result = await service.export(organization, { invitations: true }, userId);

      expect(mockInvitationRepo.find).toHaveBeenCalled();
      expect(mockCalendarRepo.find).not.toHaveBeenCalled();
      expect(mockFormRepo.find).not.toHaveBeenCalled();
      // Single CSV -> not ZIP
      expect(result.contentType).toBe('text/csv; charset=utf-8');
    });

    it('should return single CSV when only one resource and no media', async () => {
      const result = await service.export(organization, { invitations: true }, userId);

      expect(result.contentType).toBe('text/csv; charset=utf-8');
      expect(result.filename).toContain('invitations');
      expect(result.filename).toContain('.csv');
      expect(mockZipHandler.createZip).not.toHaveBeenCalled();
    });

    it('should return ZIP with manifest when multiple resources', async () => {
      const result = await service.export(
        organization,
        { invitations: true, calendars: true },
        userId,
      );

      expect(result.contentType).toBe('application/zip');
      expect(result.filename).toContain('.zip');
      expect(mockZipHandler.createZip).toHaveBeenCalledWith(
        expect.any(Map),
        expect.any(Map),
        expect.stringContaining('"version"'),
      );
    });

    it('should generate correct filename with org slug', async () => {
      const result = await service.export(organization, { invitations: true }, userId);

      expect(result.filename).toContain('mpxappointment_test-org');
    });

    it('should log audit events for start and completion', async () => {
      await service.export(organization, { invitations: true }, userId);

      const logCalls = mockAuditService.log.mock.calls;
      expect(logCalls[0][0]).toEqual(
        expect.objectContaining({ eventType: EventTypes.BULK.EXPORT_STARTED }),
      );
      expect(logCalls[1][0]).toEqual(
        expect.objectContaining({ eventType: EventTypes.BULK.EXPORT_COMPLETED }),
      );
    });
  });

  describe('generateTemplateCsv', () => {
    it('should return correct columns for each resource type', () => {
      const types = ['invitations', 'calendars', 'forms', 'calendar-forms', 'members'];
      for (const type of types) {
        const result = service.generateTemplateCsv(type);
        expect(result.data).toBeDefined();
        expect(result.filename).toContain(type);
      }
    });

    it('should throw for unknown resource type', () => {
      expect(() => service.generateTemplateCsv('unknown')).toThrow('Unknown resource type');
    });

    it('should generate header-only CSV (calls generateCsv with empty rows)', () => {
      service.generateTemplateCsv('invitations');

      expect(mockCsvParser.generateCsv).toHaveBeenCalledWith(expect.any(Array), []);
    });
  });
});
