import { BadRequestException } from '@nestjs/common';

import { BULK_MAX_ROWS } from '../constants/bulk.constants';
import { CsvParserService } from './csv-parser.service';

describe('CsvParserService', () => {
  let service: CsvParserService;

  beforeEach(() => {
    service = new CsvParserService();
  });

  describe('parseCsv', () => {
    const requiredColumns = ['email', 'role'];

    it('should parse valid CSV with all required columns', () => {
      const csv = 'email,role\njohn@example.com,admin\njane@example.com,member';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toHaveLength(0);
      expect(result.data).toHaveLength(2);
      expect(result.data[0]).toEqual(
        expect.objectContaining({ email: 'john@example.com', role: 'admin' }),
      );
    });

    it('should return errors when a required column is missing', () => {
      const csv = 'email\njohn@example.com';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toContain('Missing required column: "role"');
      expect(result.data).toHaveLength(0);
    });

    it('should return errors when multiple required columns are missing', () => {
      const csv = 'name\nfoo';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toContain('Missing required column: "email"');
      expect(result.errors).toContain('Missing required column: "role"');
    });

    it('should strip UTF-8 BOM from input', () => {
      const bom = '\uFEFF';
      const csv = `${bom}email,role\njohn@example.com,admin`;
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toHaveLength(0);
      expect(result.data).toHaveLength(1);
    });

    it('should trim column headers', () => {
      const csv = ' email , role \njohn@example.com,admin';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toHaveLength(0);
      expect(result.data[0]).toEqual(
        expect.objectContaining({ email: 'john@example.com', role: 'admin' }),
      );
    });

    it('should trim cell values', () => {
      const csv = 'email,role\n  john@example.com  ,  admin  ';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.data[0]).toEqual(
        expect.objectContaining({ email: 'john@example.com', role: 'admin' }),
      );
    });

    it('should skip completely empty rows', () => {
      const csv = 'email,role\njohn@example.com,admin\n\n\njane@example.com,member';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.data).toHaveLength(2);
    });

    it('should filter out rows where all values are empty strings', () => {
      const csv = 'email,role\njohn@example.com,admin\n,\njane@example.com,member';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.data).toHaveLength(2);
    });

    it('should throw BadRequestException when row count exceeds max', () => {
      const header = 'email,role';
      const rows = Array.from({ length: BULK_MAX_ROWS + 1 }, (_, i) => `user${i}@test.com,member`);
      const csv = [header, ...rows].join('\n');
      const buffer = Buffer.from(csv, 'utf-8');

      expect(() => service.parseCsv(buffer, requiredColumns)).toThrow(BadRequestException);
    });

    it('should accept exactly max rows without error', () => {
      const header = 'email,role';
      const rows = Array.from({ length: BULK_MAX_ROWS }, (_, i) => `user${i}@test.com,member`);
      const csv = [header, ...rows].join('\n');
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.errors).toHaveLength(0);
      expect(result.data).toHaveLength(BULK_MAX_ROWS);
    });

    it('should return empty data array when there are column errors', () => {
      const csv = 'name\nfoo';
      const buffer = Buffer.from(csv, 'utf-8');

      const result = service.parseCsv(buffer, requiredColumns);

      expect(result.data).toHaveLength(0);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('generateCsv', () => {
    it('should generate CSV string with BOM prefix', () => {
      const columns = ['email', 'role'] as const;
      const rows = [{ email: 'john@example.com', role: 'admin' }];

      const result = service.generateCsv(columns, rows);

      expect(result.charCodeAt(0)).toBe(0xfeff);
    });

    it('should quote all fields', () => {
      const columns = ['email', 'role'] as const;
      const rows = [{ email: 'john@example.com', role: 'admin' }];

      const result = service.generateCsv(columns, rows);

      expect(result).toContain('"john@example.com"');
      expect(result).toContain('"admin"');
    });

    it('should generate header-only output for empty rows', () => {
      const columns = ['email', 'role'] as const;

      const result = service.generateCsv(columns, []);
      const withoutBom = result.slice(1);

      expect(withoutBom.trim()).toBe('"email","role"');
    });

    it('should default missing keys to empty string', () => {
      const columns = ['email', 'role', 'language'] as const;
      const rows = [{ email: 'john@example.com', role: 'admin' }];

      const result = service.generateCsv(columns, rows);

      expect(result).toContain('""');
    });
  });

  describe('validateRowCount', () => {
    it('should throw BadRequestException when data exceeds max rows', () => {
      const data = new Array(BULK_MAX_ROWS + 1);

      expect(() => service.validateRowCount(data)).toThrow(BadRequestException);
    });

    it('should not throw when data is at max rows', () => {
      const data = new Array(BULK_MAX_ROWS);

      expect(() => service.validateRowCount(data)).not.toThrow();
    });

    it('should not throw for empty data', () => {
      expect(() => service.validateRowCount([])).not.toThrow();
    });
  });
});
