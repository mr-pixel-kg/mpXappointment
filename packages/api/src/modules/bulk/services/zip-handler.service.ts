import { BadRequestException, Injectable } from '@nestjs/common';
import AdmZip from 'adm-zip';

import {
  BULK_CSV_FILENAMES,
  BULK_MANIFEST_FILENAME,
  BULK_MEDIA_DIR,
} from '../constants/bulk.constants';
import type { BulkExportManifest } from '../interfaces/bulk.interfaces';

export interface ExtractedZip {
  csvFiles: Map<string, Buffer>;
  mediaFiles: Map<string, Buffer>;
  manifest?: BulkExportManifest;
}

@Injectable()
export class ZipHandlerService {
  extractZip(buffer: Buffer): ExtractedZip {
    let zip: AdmZip;
    try {
      zip = new AdmZip(buffer);
    } catch {
      throw new BadRequestException('Invalid ZIP file');
    }

    const csvFiles = new Map<string, Buffer>();
    const mediaFiles = new Map<string, Buffer>();
    let manifest: BulkExportManifest | undefined;
    const entries = zip.getEntries();

    for (const entry of entries) {
      if (entry.isDirectory) continue;

      const name = entry.entryName;

      if (name === BULK_MANIFEST_FILENAME) {
        const raw = entry.getData().toString('utf-8');
        manifest = this.tryParseManifest(raw);
        continue;
      }

      if (Object.values(BULK_CSV_FILENAMES).includes(name as never)) {
        csvFiles.set(name, entry.getData());
        continue;
      }

      if (name.startsWith(`${BULK_MEDIA_DIR}/`)) {
        mediaFiles.set(name, entry.getData());
      }
    }

    if (csvFiles.size === 0) {
      throw new BadRequestException('ZIP archive must contain at least one recognized CSV file');
    }

    return { csvFiles, mediaFiles, manifest };
  }

  createZip(
    csvFiles: Map<string, string>,
    mediaFiles?: Map<string, Buffer>,
    manifest?: string,
  ): Buffer {
    const zip = new AdmZip();

    if (manifest) {
      zip.addFile(BULK_MANIFEST_FILENAME, Buffer.from(manifest, 'utf-8'));
    }

    for (const [filename, content] of csvFiles) {
      zip.addFile(filename, Buffer.from(content, 'utf-8'));
    }

    if (mediaFiles) {
      for (const [path, data] of mediaFiles) {
        zip.addFile(path, data);
      }
    }

    return zip.toBuffer();
  }

  private tryParseManifest(raw: string): BulkExportManifest | undefined {
    try {
      return JSON.parse(raw) as BulkExportManifest;
    } catch {
      return undefined;
    }
  }
}
