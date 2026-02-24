import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { ActiveOrganization } from '../../common/decorators/active-organization.decorator';
import { ActiveUser } from '../auth/decorators/active-user.decorator';
import type { ActiveUserData } from '../auth/interfaces/active-user.interface';
import { Organization } from '../organizations/entities/organization.entity';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import {
  BULK_ALLOWED_MIMES,
  BULK_ALLOWED_ZIP_MIMES,
  BULK_MAX_CSV_SIZE,
  BULK_MAX_ZIP_SIZE,
} from './constants/bulk.constants';
import { BulkExportQueryDto } from './dto/bulk-export-query.dto';
import { BulkImportQueryDto } from './dto/bulk-import-query.dto';
import { BulkResourceType } from './interfaces/bulk.interfaces';
import { BulkExportService } from './services/bulk-export.service';
import { BulkImportService } from './services/bulk-import.service';

@ApiTags('Bulk Operations')
@ApiBearerAuth('access_token')
@Controller()
export class BulkController {
  constructor(
    private readonly bulkImportService: BulkImportService,
    private readonly bulkExportService: BulkExportService,
  ) {}

  @Post('organizations/:organizationId/bulk/import')
  @RequirePermissions(['organization:bulk.import'])
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: BULK_MAX_ZIP_SIZE } }))
  @ApiOperation({ summary: 'Bulk import' })
  @ApiConsumes('multipart/form-data')
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @ApiResponse({ status: 201, description: 'Import results (array — one per resource type)' })
  async bulkImport(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
    @UploadedFile() file: Express.Multer.File,
    @Query() query: BulkImportQueryDto,
  ) {
    this.validateFile(file);

    const isZip =
      BULK_ALLOWED_ZIP_MIMES.includes(file.mimetype) || file.originalname.endsWith('.zip');

    if (isZip) {
      const resourceTypes = this.getSelectedResourceTypes(query);
      return this.bulkImportService.importZip(
        file,
        organization,
        activeUser.userId,
        query.validate ?? false,
        query.upsert ?? false,
        resourceTypes,
      );
    }

    if (!query.resourceType) {
      throw new BadRequestException(
        'resourceType query parameter is required when uploading a CSV file.',
      );
    }

    const result = await this.bulkImportService.importResource(
      query.resourceType,
      file,
      organization,
      activeUser.userId,
      query.validate ?? false,
      query.upsert ?? false,
    );

    return { results: [result] };
  }

  @Get('organizations/:organizationId/export')
  @RequirePermissions(['organization:bulk.export'])
  @ApiOperation({ summary: 'Export organization data' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiResponse({ status: 200, description: 'CSV or ZIP file' })
  async exportOrganization(
    @ActiveUser() activeUser: ActiveUserData,
    @ActiveOrganization('organization') organization: Organization,
    @Query() query: BulkExportQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const result = await this.bulkExportService.export(organization, query, activeUser.userId);

    res.set({
      'Content-Type': result.contentType,
      'Content-Disposition': `attachment; filename="${result.filename}"`,
    });

    return new StreamableFile(result.data);
  }

  @Get('organizations/:organizationId/bulk/templates/:resourceType')
  @RequirePermissions(['organization:bulk.import'])
  @ApiOperation({ summary: 'Download CSV template' })
  @ApiParam({ name: 'organizationId', format: 'uuid' })
  @ApiParam({
    name: 'resourceType',
    enum: ['invitations', 'calendars', 'forms', 'calendar-forms', 'members'],
  })
  @ApiResponse({ status: 200, description: 'CSV template file' })
  downloadTemplate(
    @Param('resourceType') resourceType: string,
    @Res({ passthrough: true }) res: Response,
  ): StreamableFile {
    const validTypes = ['invitations', 'calendars', 'forms', 'calendar-forms', 'members'];
    if (!validTypes.includes(resourceType)) {
      throw new BadRequestException(`Invalid resource type: ${resourceType}`);
    }

    const { data, filename } = this.bulkExportService.generateTemplateCsv(resourceType);

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });

    return new StreamableFile(Buffer.from(data, 'utf-8'));
  }

  private getSelectedResourceTypes(query: BulkImportQueryDto): BulkResourceType[] | undefined {
    const anySelected =
      query.invitations || query.calendars || query.forms || query.calendarForms || query.members;
    if (!anySelected) return undefined;

    const types: BulkResourceType[] = [];
    if (query.invitations) types.push(BulkResourceType.INVITATIONS);
    if (query.calendars) types.push(BulkResourceType.CALENDARS);
    if (query.forms) types.push(BulkResourceType.FORMS);
    if (query.calendarForms) types.push(BulkResourceType.CALENDAR_FORMS);
    if (query.members) types.push(BulkResourceType.MEMBERS);
    return types;
  }

  private validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    const isValidMime = BULK_ALLOWED_MIMES.includes(file.mimetype);
    const isValidExt = file.originalname.endsWith('.csv') || file.originalname.endsWith('.zip');

    if (!isValidMime && !isValidExt) {
      throw new BadRequestException('Invalid file type. Allowed: .csv, .zip');
    }

    if (file.originalname.endsWith('.csv') && file.size > BULK_MAX_CSV_SIZE) {
      throw new BadRequestException('CSV file exceeds maximum size of 10MB');
    }
  }
}
