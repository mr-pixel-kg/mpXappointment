import { BadRequestException } from '@nestjs/common';
import AdmZip from 'adm-zip';

import {
  BULK_CSV_FILENAMES,
  BULK_MANIFEST_FILENAME,
  BULK_MEDIA_DIR,
} from '../constants/bulk.constants';
import { ZipHandlerService } from './zip-handler.service';

describe('ZipHandlerService', () => {
  let service: ZipHandlerService;

  beforeEach(() => {
    service = new ZipHandlerService();
  });

  const createTestZip = (files: { name: string; content: string | Buffer }[]): Buffer => {
    const zip = new AdmZip();
    for (const file of files) {
      if (typeof file.content === 'string') {
        zip.addFile(file.name, Buffer.from(file.content, 'utf-8'));
      } else {
        zip.addFile(file.name, file.content);
      }
    }
    return zip.toBuffer();
  };

  describe('extractZip', () => {
    it('should extract recognized CSV files into csvFiles map', () => {
      const buffer = createTestZip([
        { name: BULK_CSV_FILENAMES.invitations, content: 'email,role\na@b.com,member' },
        { name: BULK_CSV_FILENAMES.calendars, content: 'name,owner\nCal,user@test.com' },
      ]);

      const result = service.extractZip(buffer);

      expect(result.csvFiles.size).toBe(2);
      expect(result.csvFiles.has(BULK_CSV_FILENAMES.invitations)).toBe(true);
      expect(result.csvFiles.has(BULK_CSV_FILENAMES.calendars)).toBe(true);
    });

    it('should extract media files from media/ directory', () => {
      const mediaContent = Buffer.from('fake-image-data');
      const buffer = createTestZip([
        { name: BULK_CSV_FILENAMES.calendars, content: 'name,owner\nCal,user' },
        { name: `${BULK_MEDIA_DIR}/calendars/avatars/media-1.webp`, content: mediaContent },
      ]);

      const result = service.extractZip(buffer);

      expect(result.mediaFiles.size).toBe(1);
      expect(result.mediaFiles.has(`${BULK_MEDIA_DIR}/calendars/avatars/media-1.webp`)).toBe(true);
    });

    it('should parse valid manifest.json', () => {
      const manifest = {
        version: '1.0.0',
        exportedAt: '2024-01-01T00:00:00.000Z',
        organization: { id: 'org-1', name: 'Test', slug: 'test' },
        exportedBy: 'user-1',
        contents: [],
        mediaCount: 0,
      };
      const buffer = createTestZip([
        { name: BULK_CSV_FILENAMES.invitations, content: 'email,role\na@b.com,member' },
        { name: BULK_MANIFEST_FILENAME, content: JSON.stringify(manifest) },
      ]);

      const result = service.extractZip(buffer);

      expect(result.manifest).toBeDefined();
      expect(result.manifest?.version).toBe('1.0.0');
      expect(result.manifest?.organization.slug).toBe('test');
    });

    it('should set manifest to undefined when manifest.json is invalid JSON', () => {
      const buffer = createTestZip([
        { name: BULK_CSV_FILENAMES.invitations, content: 'email,role\na@b.com,member' },
        { name: BULK_MANIFEST_FILENAME, content: 'not-valid-json{{{' },
      ]);

      const result = service.extractZip(buffer);

      expect(result.manifest).toBeUndefined();
    });

    it('should ignore unrecognized files', () => {
      const buffer = createTestZip([
        { name: BULK_CSV_FILENAMES.invitations, content: 'email,role\na@b.com,member' },
        { name: 'readme.txt', content: 'Hello' },
        { name: 'random.csv', content: 'a,b\n1,2' },
      ]);

      const result = service.extractZip(buffer);

      expect(result.csvFiles.size).toBe(1);
      expect(result.mediaFiles.size).toBe(0);
    });

    it('should throw BadRequestException when ZIP contains no recognized CSV files', () => {
      const buffer = createTestZip([{ name: 'readme.txt', content: 'Hello' }]);

      expect(() => service.extractZip(buffer)).toThrow(BadRequestException);
      expect(() => service.extractZip(buffer)).toThrow(
        'ZIP archive must contain at least one recognized CSV file',
      );
    });

    it('should throw BadRequestException when buffer is not a valid ZIP', () => {
      const buffer = Buffer.from('not-a-zip-file');

      expect(() => service.extractZip(buffer)).toThrow(BadRequestException);
      expect(() => service.extractZip(buffer)).toThrow('Invalid ZIP file');
    });
  });

  describe('createZip', () => {
    it('should create a ZIP buffer containing all provided CSV files', () => {
      const csvFiles = new Map<string, string>([
        [BULK_CSV_FILENAMES.invitations, 'email,role\na@b.com,member'],
      ]);

      const result = service.createZip(csvFiles);

      const zip = new AdmZip(result);
      const entries = zip.getEntries().map((e) => e.entryName);
      expect(entries).toContain(BULK_CSV_FILENAMES.invitations);
    });

    it('should include manifest.json when manifest string is provided', () => {
      const csvFiles = new Map<string, string>([
        [BULK_CSV_FILENAMES.invitations, 'email,role\na@b.com,member'],
      ]);
      const manifest = JSON.stringify({ version: '1.0.0' });

      const result = service.createZip(csvFiles, undefined, manifest);

      const zip = new AdmZip(result);
      const entries = zip.getEntries().map((e) => e.entryName);
      expect(entries).toContain(BULK_MANIFEST_FILENAME);
    });

    it('should include media files when provided', () => {
      const csvFiles = new Map<string, string>([
        [BULK_CSV_FILENAMES.calendars, 'name,owner\nCal,user'],
      ]);
      const mediaFiles = new Map<string, Buffer>([
        [`${BULK_MEDIA_DIR}/calendars/avatars/m1.webp`, Buffer.from('image-data')],
      ]);

      const result = service.createZip(csvFiles, mediaFiles);

      const zip = new AdmZip(result);
      const entries = zip.getEntries().map((e) => e.entryName);
      expect(entries).toContain(`${BULK_MEDIA_DIR}/calendars/avatars/m1.webp`);
    });

    it('should create a valid ZIP that can be extracted back (round-trip)', () => {
      const csvFiles = new Map<string, string>([
        [BULK_CSV_FILENAMES.invitations, 'email,role\na@b.com,member'],
        [BULK_CSV_FILENAMES.calendars, 'name,owner\nCal,user'],
      ]);
      const manifest = JSON.stringify({ version: '1.0.0' });

      const zipBuffer = service.createZip(csvFiles, undefined, manifest);
      const extracted = service.extractZip(zipBuffer);

      expect(extracted.csvFiles.size).toBe(2);
      expect(extracted.manifest).toBeDefined();
      expect(extracted.manifest?.version).toBe('1.0.0');
    });
  });
});
