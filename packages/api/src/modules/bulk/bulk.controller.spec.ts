import { BadRequestException, StreamableFile } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { BulkResourceType } from './interfaces/bulk.interfaces';
import { BulkController } from './bulk.controller';
import { BulkExportService } from './services/bulk-export.service';
import { BulkImportService } from './services/bulk-import.service';

describe('BulkController', () => {
  let controller: BulkController;
  let mockImportService: jest.Mocked<Pick<BulkImportService, 'importResource' | 'importZip'>>;
  let mockExportService: jest.Mocked<Pick<BulkExportService, 'export' | 'generateTemplateCsv'>>;

  const activeUser = { userId: 'user-1' } as never;
  const organization = { id: 'org-1', name: 'Test Org', slug: 'test-org' } as never;

  const createFile = (mimetype: string, originalname: string, size = 100): Express.Multer.File =>
    ({
      buffer: Buffer.alloc(size),
      mimetype,
      originalname,
      size,
    }) as Express.Multer.File;

  beforeEach(async () => {
    mockImportService = {
      importResource: jest.fn().mockResolvedValue({
        resourceType: BulkResourceType.INVITATIONS,
        total: 1,
        created: 1,
        updated: 0,
        skipped: 0,
        failed: 0,
        dryRun: false,
        results: [],
      }),
      importZip: jest.fn().mockResolvedValue({ results: [] }),
    };

    mockExportService = {
      export: jest.fn().mockResolvedValue({
        data: Buffer.from('csv-data'),
        filename: 'export.csv',
        contentType: 'text/csv',
      }),
      generateTemplateCsv: jest.fn().mockReturnValue({
        data: 'template-csv',
        filename: 'template.csv',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BulkController],
      providers: [
        { provide: BulkImportService, useValue: mockImportService },
        { provide: BulkExportService, useValue: mockExportService },
      ],
    }).compile();

    controller = module.get<BulkController>(BulkController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('bulkImport', () => {
    it('should throw BadRequestException when no file uploaded', async () => {
      await expect(
        controller.bulkImport(activeUser, organization, undefined as never, {}),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for invalid MIME type', async () => {
      const file = createFile('application/json', 'data.json');

      await expect(controller.bulkImport(activeUser, organization, file, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for oversized CSV', async () => {
      const file = createFile('text/csv', 'large.csv', 11 * 1024 * 1024);

      await expect(controller.bulkImport(activeUser, organization, file, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should route ZIP files to importZip', async () => {
      const file = createFile('application/zip', 'data.zip');

      await controller.bulkImport(activeUser, organization, file, {});

      expect(mockImportService.importZip).toHaveBeenCalled();
      expect(mockImportService.importResource).not.toHaveBeenCalled();
    });

    it('should route CSV files to importResource', async () => {
      const file = createFile('text/csv', 'data.csv');

      await controller.bulkImport(activeUser, organization, file, {
        resourceType: BulkResourceType.INVITATIONS,
      });

      expect(mockImportService.importResource).toHaveBeenCalled();
      expect(mockImportService.importZip).not.toHaveBeenCalled();
    });

    it('should throw when CSV uploaded without resourceType', async () => {
      const file = createFile('text/csv', 'data.csv');

      await expect(controller.bulkImport(activeUser, organization, file, {})).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should detect ZIP by .zip extension even if MIME is generic', async () => {
      const file = createFile('application/octet-stream', 'data.zip');

      await controller.bulkImport(activeUser, organization, file, {});

      expect(mockImportService.importZip).toHaveBeenCalled();
    });
  });

  describe('exportOrganization', () => {
    it('should set headers and return StreamableFile', async () => {
      const mockRes = { set: jest.fn() } as never;

      const result = await controller.exportOrganization(activeUser, organization, {}, mockRes);

      expect(result).toBeInstanceOf(StreamableFile);
      expect((mockRes as { set: jest.Mock }).set).toHaveBeenCalledWith(
        expect.objectContaining({
          'Content-Type': 'text/csv',
          'Content-Disposition': expect.stringContaining('export.csv'),
        }),
      );
    });
  });

  describe('downloadTemplate', () => {
    it('should throw for invalid resource type', () => {
      const mockRes = { set: jest.fn() } as never;

      expect(() => controller.downloadTemplate('unknown', mockRes)).toThrow(BadRequestException);
    });

    it('should return StreamableFile for valid resource type', () => {
      const mockRes = { set: jest.fn() } as never;

      const result = controller.downloadTemplate('invitations', mockRes);

      expect(result).toBeInstanceOf(StreamableFile);
      expect((mockRes as { set: jest.Mock }).set).toHaveBeenCalledWith(
        expect.objectContaining({ 'Content-Type': 'text/csv; charset=utf-8' }),
      );
    });
  });
});
