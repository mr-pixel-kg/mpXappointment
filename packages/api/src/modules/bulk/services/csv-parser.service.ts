import { BadRequestException, Injectable } from '@nestjs/common';
import * as Papa from 'papaparse';

import { BULK_MAX_ROWS } from '../constants/bulk.constants';

@Injectable()
export class CsvParserService {
  parseCsv<T extends Record<string, string>>(
    buffer: Buffer,
    requiredColumns: readonly string[],
  ): { data: T[]; errors: string[] } {
    const content = this.stripBom(buffer.toString('utf-8'));

    const result = Papa.parse<T>(content, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (header) => header.trim(),
      transform: (value) => value.trim(),
    });

    const errors: string[] = [];

    if (result.errors.length > 0) {
      for (const error of result.errors) {
        if (error.type === 'FieldMismatch' && error.code === 'TooFewFields') {
          continue;
        }
        errors.push(`Row ${(error.row ?? 0) + 2}: ${error.message}`);
      }
    }

    const headers = result.meta.fields ?? [];
    for (const col of requiredColumns) {
      if (!headers.includes(col)) {
        errors.push(`Missing required column: "${col}"`);
      }
    }

    if (errors.length > 0) {
      return { data: [], errors };
    }

    const data = result.data.filter((row) => {
      return Object.values(row).some((v) => v !== '');
    });

    this.validateRowCount(data);

    return { data, errors: [] };
  }

  generateCsv(columns: readonly string[], rows: Record<string, unknown>[]): string {
    const bom = '\uFEFF';
    const csv = Papa.unparse(
      {
        fields: [...columns],
        data: rows.map((row) => columns.map((col) => row[col] ?? '')),
      },
      { quotes: true },
    );
    return bom + csv;
  }

  validateRowCount(data: unknown[]): void {
    if (data.length > BULK_MAX_ROWS) {
      throw new BadRequestException(
        `CSV exceeds maximum of ${BULK_MAX_ROWS} rows (found ${data.length})`,
      );
    }
  }

  private stripBom(content: string): string {
    if (content.charCodeAt(0) === 0xfeff) {
      return content.slice(1);
    }
    return content;
  }
}
