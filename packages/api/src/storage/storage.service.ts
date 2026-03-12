import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Readable } from 'stream';
import { Repository } from 'typeorm';

import { PaginationMetaDto } from '../common/dto/paginated-response.dto';
import { SortOrder } from '../common/enums/sort-order.enum';
import { Media } from '../modules/media/entities/media.entity';
import { MediaUrlHolder } from '../modules/media/media-url.holder';
import { STORAGE_PROVIDER_TOKEN } from './constants/storage.constants';
import { type StorageByOrgQueryDto, StorageByOrgSortField } from './dto/storage-by-org-query.dto';
import { type StorageByOrganizationItemDto } from './dto/storage-by-org-response.dto';
import { type StorageStatsResponseDto } from './dto/storage-stats-response.dto';
import type {
  FileMetadata,
  ListObjectsOptions,
  ObjectInfo,
  UploadResult,
} from './interfaces/storage.interface';
import type { StorageProvider } from './providers/storage-provider.interface';

const DEFAULT_PRESIGNED_EXPIRY = 3600;

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);

  constructor(
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageProvider,
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
  ) {
    this.logger.debug('Storage service initialized');
  }

  async ensureBucket(bucket: string, publicRead = false): Promise<void> {
    const exists = await this.storageProvider.bucketExists(bucket);
    if (!exists) {
      await this.storageProvider.createBucket(bucket, undefined, publicRead);
      this.logger.log(`Bucket created: ${bucket}`);
    }
  }

  async setBucketPolicy(bucket: string, policy: string): Promise<void> {
    await this.storageProvider.setBucketPolicy(bucket, policy);
    this.logger.log(`Bucket policy set: ${bucket}`);
  }

  async bucketExists(bucket: string): Promise<boolean> {
    return this.storageProvider.bucketExists(bucket);
  }

  async createBucket(bucket: string, region?: string): Promise<void> {
    return this.storageProvider.createBucket(bucket, region);
  }

  async deleteBucket(bucket: string): Promise<void> {
    return this.storageProvider.deleteBucket(bucket);
  }

  async uploadFile(
    bucket: string,
    objectName: string,
    data: Buffer | Readable,
    options?: {
      contentType?: string;
      metadata?: Record<string, string>;
      size?: number;
    },
  ): Promise<UploadResult> {
    await this.ensureBucket(bucket);
    return this.storageProvider.upload({
      bucket,
      objectName,
      data,
      ...options,
    });
  }

  async download(bucket: string, objectName: string): Promise<Readable> {
    return this.storageProvider.download({ bucket, objectName });
  }

  async delete(bucket: string, objectName: string): Promise<void> {
    return this.storageProvider.delete({ bucket, objectName });
  }

  async exists(bucket: string, objectName: string): Promise<boolean> {
    return this.storageProvider.exists(bucket, objectName);
  }

  async getMetadata(bucket: string, objectName: string): Promise<FileMetadata> {
    return this.storageProvider.getMetadata(bucket, objectName);
  }

  async listObjects(options: ListObjectsOptions): Promise<ObjectInfo[]> {
    return this.storageProvider.listObjects(options);
  }

  async getPresignedUrl(
    bucket: string,
    objectName: string,
    expirySeconds?: number,
  ): Promise<string> {
    return this.storageProvider.getPresignedUrl({
      bucket,
      objectName,
      expirySeconds: expirySeconds || DEFAULT_PRESIGNED_EXPIRY,
    });
  }

  async getPresignedUploadUrl(
    bucket: string,
    objectName: string,
    expirySeconds?: number,
  ): Promise<string> {
    await this.ensureBucket(bucket);
    return this.storageProvider.getPresignedPutUrl({
      bucket,
      objectName,
      expirySeconds: expirySeconds || DEFAULT_PRESIGNED_EXPIRY,
    });
  }

  async verifyConnection(): Promise<boolean> {
    return this.storageProvider.verify();
  }

  async getStorageStats(organizationId?: string): Promise<StorageStatsResponseDto> {
    const manager = this.mediaRepository.manager;

    let mediaCte = '';
    let fromClause = 'FROM media m';
    let whereClause = 'WHERE m."deletedAt" IS NULL';
    const params: unknown[] = [];

    if (organizationId) {
      params.push(organizationId);
      mediaCte = `
        WITH org_media AS (
          SELECT m.id FROM media m
          WHERE m."deletedAt" IS NULL
          AND (
            m.key LIKE 'organizations/' || $1::text || '/%'
            OR EXISTS (
              SELECT 1 FROM calendars c
              WHERE c."organizationId" = $1::uuid
              AND m.key LIKE 'calendars/' || c.id::text || '/%'
            )
            OR EXISTS (
              SELECT 1 FROM forms f
              WHERE f."organizationId" = $1::uuid
              AND m.key LIKE 'forms/' || f.id::text || '/%'
            )
          )
        )
      `;
      fromClause = 'FROM media m INNER JOIN org_media om ON om.id = m.id';
      whereClause = 'WHERE m."deletedAt" IS NULL';
    }

    const baseQuery = `${mediaCte} SELECT`;

    const [summaryResult, mimeTypeResult, resourceTypeResult, growthResult] = await Promise.all([
      manager.query<Array<{ totalFiles: string; totalSize: string; averageFileSize: string }>>(
        `${baseQuery}
          COUNT(*)::int AS "totalFiles",
          COALESCE(SUM(m.size), 0)::text AS "totalSize",
          COALESCE(AVG(m.size), 0)::text AS "averageFileSize"
        ${fromClause}
        ${whereClause}`,
        params,
      ),

      manager.query<Array<{ mimeType: string; count: string; totalSize: string }>>(
        `${baseQuery}
          m."mimeType",
          COUNT(*)::int AS count,
          COALESCE(SUM(m.size), 0)::text AS "totalSize"
        ${fromClause}
        ${whereClause}
        GROUP BY m."mimeType"
        ORDER BY SUM(m.size) DESC`,
        params,
      ),

      manager.query<Array<{ resourceType: string; count: string; totalSize: string }>>(
        `${baseQuery}
          SPLIT_PART(m.key, '/', 1) AS "resourceType",
          COUNT(*)::int AS count,
          COALESCE(SUM(m.size), 0)::text AS "totalSize"
        ${fromClause}
        ${whereClause}
        GROUP BY SPLIT_PART(m.key, '/', 1)
        ORDER BY SUM(m.size) DESC`,
        params,
      ),

      manager.query<Array<{ month: string; count: string; totalSize: string }>>(
        `${baseQuery}
          TO_CHAR(DATE_TRUNC('month', m."createdAt"), 'YYYY-MM') AS month,
          COUNT(*)::int AS count,
          COALESCE(SUM(m.size), 0)::text AS "totalSize"
        ${fromClause}
        ${whereClause}
        GROUP BY DATE_TRUNC('month', m."createdAt")
        ORDER BY DATE_TRUNC('month', m."createdAt") ASC`,
        params,
      ),
    ]);

    const summary = summaryResult[0] || { totalFiles: 0, totalSize: '0', averageFileSize: '0' };
    const totalSize = BigInt(summary.totalSize);

    const byMimeType = mimeTypeResult.map((row) => ({
      mimeType: row.mimeType,
      count: Number(row.count),
      totalSize: row.totalSize,
      percentage:
        totalSize > 0n ? Math.round(Number((BigInt(row.totalSize) * 10000n) / totalSize) / 100) : 0,
    }));

    const byResourceType = resourceTypeResult.map((row) => ({
      resourceType: row.resourceType,
      count: Number(row.count),
      totalSize: row.totalSize,
      percentage:
        totalSize > 0n ? Math.round(Number((BigInt(row.totalSize) * 10000n) / totalSize) / 100) : 0,
    }));

    let cumulativeSize = 0n;
    const growth = growthResult.map((row) => {
      cumulativeSize += BigInt(row.totalSize);
      return {
        month: row.month,
        count: Number(row.count),
        totalSize: row.totalSize,
        cumulativeSize: cumulativeSize.toString(),
      };
    });

    return {
      summary: {
        totalSize: summary.totalSize,
        totalFiles: Number(summary.totalFiles),
        averageFileSize: summary.averageFileSize,
      },
      byMimeType,
      byResourceType,
      growth,
    };
  }

  async getStorageByOrganization(
    query: StorageByOrgQueryDto,
  ): Promise<{ items: StorageByOrganizationItemDto[]; meta: PaginationMetaDto }> {
    const manager = this.mediaRepository.manager;
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const offset = (page - 1) * limit;
    const sortOrder = query.sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';

    let sortColumn: string;
    switch (query.sortBy) {
      case StorageByOrgSortField.ORGANIZATION_NAME:
        sortColumn = 'o.name';
        break;
      case StorageByOrgSortField.FILE_COUNT:
        sortColumn = 'count';
        break;
      case StorageByOrgSortField.TOTAL_SIZE:
      default:
        sortColumn = '"totalSize"';
        break;
    }

    const params: unknown[] = [];
    let searchClause = '';

    if (query.search) {
      params.push(`%${query.search}%`);
      searchClause = `AND (o.name ILIKE $${params.length} OR o.slug ILIKE $${params.length})`;
    }

    const baseCte = `
      WITH media_org AS (
        SELECT
          m.id AS media_id,
          m.size,
          CASE
            WHEN m.key LIKE 'organizations/%' THEN SPLIT_PART(m.key, '/', 2)::uuid
            WHEN m.key LIKE 'calendars/%' THEN (
              SELECT c."organizationId" FROM calendars c
              WHERE c.id = SPLIT_PART(m.key, '/', 2)::uuid
              LIMIT 1
            )
            WHEN m.key LIKE 'forms/%' THEN (
              SELECT f."organizationId" FROM forms f
              WHERE f.id = SPLIT_PART(m.key, '/', 2)::uuid
              LIMIT 1
            )
            ELSE NULL
          END AS "organizationId"
        FROM media m
        WHERE m."deletedAt" IS NULL
      ),
      org_stats AS (
        SELECT
          mo."organizationId",
          COUNT(*)::int AS count,
          COALESCE(SUM(mo.size), 0) AS "totalSize"
        FROM media_org mo
        WHERE mo."organizationId" IS NOT NULL
        GROUP BY mo."organizationId"
      )
    `;

    const [countResult, items] = await Promise.all([
      manager.query<Array<{ total: string }>>(
        `${baseCte}
        SELECT COUNT(*)::int AS total
        FROM org_stats os
        INNER JOIN organizations o ON o.id = os."organizationId"
        WHERE o."deletedAt" IS NULL
        ${searchClause}`,
        params,
      ),

      manager.query<
        Array<{
          organizationId: string;
          organizationName: string;
          organizationSlug: string;
          logoBucket: string | null;
          logoKey: string | null;
          count: string;
          totalSize: string;
        }>
      >(
        `${baseCte}
        SELECT
          os."organizationId",
          o.name AS "organizationName",
          o.slug AS "organizationSlug",
          logo.bucket AS "logoBucket",
          logo.key AS "logoKey",
          os.count,
          os."totalSize"::text
        FROM org_stats os
        INNER JOIN organizations o ON o.id = os."organizationId"
        LEFT JOIN media logo ON logo.id = o.logo_id AND logo."deletedAt" IS NULL
        WHERE o."deletedAt" IS NULL
        ${searchClause}
        ORDER BY ${sortColumn} ${sortOrder}
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      ),
    ]);

    const totalItems = Number(countResult[0]?.total ?? 0);
    const grandTotalResult = await manager.query<Array<{ grandTotal: string }>>(
      `SELECT COALESCE(SUM(m.size), 0)::text AS "grandTotal"
       FROM media m WHERE m."deletedAt" IS NULL`,
    );
    const grandTotal = BigInt(grandTotalResult[0]?.grandTotal ?? '0');

    const mappedItems: StorageByOrganizationItemDto[] = items.map((row) => ({
      organizationId: row.organizationId,
      organizationName: row.organizationName,
      organizationSlug: row.organizationSlug,
      logoUrl:
        row.logoBucket && row.logoKey ? MediaUrlHolder.getUrl(row.logoBucket, row.logoKey) : null,
      count: Number(row.count),
      totalSize: row.totalSize,
      percentage:
        grandTotal > 0n
          ? Math.round(Number((BigInt(row.totalSize) * 10000n) / grandTotal) / 100)
          : 0,
    }));

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items: mappedItems,
      meta: {
        itemCount: mappedItems.length,
        totalItems,
        itemsPerPage: limit,
        totalPages,
        currentPage: page,
      },
    };
  }
}
