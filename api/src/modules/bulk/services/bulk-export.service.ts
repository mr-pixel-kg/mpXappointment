import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditService } from '../../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../../audit/constants/audit.constants';
import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { FormRole } from '../../../common/enums/form-role.enum';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarForm } from '../../calendars/entities/calendar-form.entity';
import { Form } from '../../forms/entities/form.entity';
import { OrganizationInvitation } from '../../invitations/entities/organization-invitation.entity';
import { InvitationStatus } from '../../invitations/enums/invitation-status.enum';
import { Membership } from '../../memberships/entities/membership.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { StorageService } from '../../../storage/storage.service';
import {
  BULK_CSV_FILENAMES,
  BULK_EXPORT_PREFIX,
  formatExportTimestamp,
  mediaPath,
} from '../constants/bulk.constants';
import { BulkExportQueryDto } from '../dto/bulk-export-query.dto';
import {
  BulkExportManifest,
  CALENDAR_CSV_COLUMNS,
  CALENDAR_FORM_CSV_COLUMNS,
  FORM_CSV_COLUMNS,
  INVITATION_CSV_COLUMNS,
  MEMBER_CSV_COLUMNS,
} from '../interfaces/bulk.interfaces';

import * as packageJson from '../../../../package.json';
import { CsvParserService } from './csv-parser.service';
import { ZipHandlerService } from './zip-handler.service';

@Injectable()
export class BulkExportService {
  private readonly logger = new Logger(BulkExportService.name);

  constructor(
    @InjectRepository(OrganizationInvitation)
    private readonly invitationRepository: Repository<OrganizationInvitation>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    private readonly csvParserService: CsvParserService,
    private readonly zipHandlerService: ZipHandlerService,
    private readonly storageService: StorageService,
    private readonly auditService: AuditService,
  ) {}

  async export(
    organization: Organization,
    query: BulkExportQueryDto,
    userId: string,
  ): Promise<{ data: Buffer; filename: string; contentType: string }> {
    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BULK.EXPORT_STARTED,
      resourceType: 'bulk',
      resourceId: organization.id,
      status: AuditStatus.SUCCESS,
      metadata: { ...query },
    });

    const csvFiles = new Map<string, string>();
    const mediaFiles = new Map<string, Buffer>();

    const anySelected =
      query.invitations || query.calendars || query.forms || query.calendarForms || query.members;
    const exportAll = !anySelected;

    if (exportAll || query.invitations) {
      csvFiles.set(BULK_CSV_FILENAMES.invitations, await this.exportInvitations(organization.id));
    }

    if (exportAll || query.calendars) {
      csvFiles.set(BULK_CSV_FILENAMES.calendars, await this.exportCalendars(organization.id));

      if (query.includeMedia) {
        await this.exportCalendarAvatars(organization.id, mediaFiles);
      }
    }

    if (exportAll || query.forms) {
      csvFiles.set(BULK_CSV_FILENAMES.forms, await this.exportForms(organization.id));
    }

    if (exportAll || query.calendarForms) {
      csvFiles.set(
        BULK_CSV_FILENAMES.calendarForms,
        await this.exportCalendarForms(organization.id),
      );
    }

    if (exportAll || query.members) {
      csvFiles.set(BULK_CSV_FILENAMES.members, await this.exportMembers(organization.id));
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BULK.EXPORT_COMPLETED,
      resourceType: 'bulk',
      resourceId: organization.id,
      status: AuditStatus.SUCCESS,
      metadata: { csvCount: csvFiles.size, mediaCount: mediaFiles.size },
    });

    const orgSlug = organization.slug || 'export';
    const timestamp = formatExportTimestamp();

    if (csvFiles.size === 1 && mediaFiles.size === 0) {
      const [originalFilename, content] = [...csvFiles.entries()][0];
      const resourceName = originalFilename.replace('.csv', '');
      const filename = `${BULK_EXPORT_PREFIX}_${orgSlug}_${resourceName}_${timestamp}.csv`;
      return {
        data: Buffer.from(content, 'utf-8'),
        filename,
        contentType: 'text/csv; charset=utf-8',
      };
    }

    // Build manifest
    const manifest: BulkExportManifest = {
      version: packageJson.version,
      exportedAt: new Date().toISOString(),
      organization: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
      },
      exportedBy: userId,
      contents: [...csvFiles.entries()].map(([filename, content]) => {
        const lines = content.split('\n').filter((l) => l.trim().length > 0);
        return {
          resourceType:
            Object.entries(BULK_CSV_FILENAMES).find(([, v]) => v === filename)?.[0] ?? filename,
          filename,
          rowCount: Math.max(0, lines.length - 1),
        };
      }),
      mediaCount: mediaFiles.size,
    };

    const zipBuffer = this.zipHandlerService.createZip(
      csvFiles,
      mediaFiles,
      JSON.stringify(manifest, null, 2),
    );
    return {
      data: zipBuffer,
      filename: `${BULK_EXPORT_PREFIX}_${orgSlug}_export_${timestamp}.zip`,
      contentType: 'application/zip',
    };
  }

  private async exportInvitations(organizationId: string): Promise<string> {
    const invitations = await this.invitationRepository.find({
      where: { organization: { id: organizationId }, status: InvitationStatus.PENDING },
    });

    const rows = invitations.map((inv) => ({
      email: inv.email,
      role: inv.role,
      language: '',
    }));

    return this.csvParserService.generateCsv(INVITATION_CSV_COLUMNS.all, rows);
  }

  private async exportCalendars(organizationId: string): Promise<string> {
    const calendars = await this.calendarRepository.find({
      where: { organization: { id: organizationId } },
      relations: ['members', 'members.user', 'avatar'],
    });

    const rows = calendars.map((cal) => {
      const owner = cal.members.find((m) => m.role === CalendarRole.OWNER);
      const editors = cal.members.filter((m) => m.role === CalendarRole.EDITOR);
      const viewers = cal.members.filter((m) => m.role === CalendarRole.VIEWER);

      return {
        name: cal.name,
        slug: cal.slug,
        description: cal.description || '',
        color: cal.color || '',
        timezone: cal.timezone,
        visibility: cal.visibility,
        isActive: String(cal.isActive),
        owner: owner?.user?.email || '',
        editors: editors
          .map((e) => e.user?.email)
          .filter(Boolean)
          .join(','),
        viewers: viewers
          .map((v) => v.user?.email)
          .filter(Boolean)
          .join(','),
        avatarMediaId: cal.avatar?.id || '',
        avatarUrl: '',
      };
    });

    return this.csvParserService.generateCsv(CALENDAR_CSV_COLUMNS.all, rows);
  }

  private async exportForms(organizationId: string): Promise<string> {
    const forms = await this.formRepository.find({
      where: { organization: { id: organizationId } },
      relations: ['members', 'members.user'],
    });

    const rows = forms.map((form) => {
      const owner = form.members.find((m) => m.role === FormRole.OWNER);
      const editors = form.members.filter((m) => m.role === FormRole.EDITOR);
      const viewers = form.members.filter((m) => m.role === FormRole.VIEWER);

      return {
        name: form.name,
        slug: form.slug,
        description: form.description || '',
        color: form.color || '',
        visibility: form.visibility,
        isActive: String(form.isActive),
        schema: form.schema ? JSON.stringify(form.schema) : '',
        owner: owner?.user?.email || '',
        editors: editors
          .map((e) => e.user?.email)
          .filter(Boolean)
          .join(','),
        viewers: viewers
          .map((v) => v.user?.email)
          .filter(Boolean)
          .join(','),
      };
    });

    return this.csvParserService.generateCsv(FORM_CSV_COLUMNS.all, rows);
  }

  private async exportCalendarForms(organizationId: string): Promise<string> {
    const calendarForms = await this.calendarFormRepository
      .createQueryBuilder('cf')
      .innerJoinAndSelect('cf.calendar', 'calendar')
      .innerJoinAndSelect('cf.form', 'form')
      .where('calendar.organizationId = :organizationId', { organizationId })
      .getMany();

    const rows = calendarForms.map((cf) => ({
      calendar: cf.calendar.slug,
      form: cf.form.slug,
      slug: cf.slug,
      isActive: String(cf.isActive),
      confirmationRequired: String(cf.confirmationRequired),
    }));

    return this.csvParserService.generateCsv(CALENDAR_FORM_CSV_COLUMNS.all, rows);
  }

  private async exportCalendarAvatars(
    organizationId: string,
    mediaFiles: Map<string, Buffer>,
  ): Promise<void> {
    const calendars = await this.calendarRepository.find({
      where: { organization: { id: organizationId } },
      relations: ['avatar'],
    });

    for (const calendar of calendars) {
      if (!calendar.avatar) continue;

      try {
        const stream = await this.storageService.download(
          calendar.avatar.bucket,
          calendar.avatar.key,
        );
        const chunks: Buffer[] = [];
        for await (const chunk of stream) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
        }
        const buffer = Buffer.concat(chunks);
        mediaFiles.set(mediaPath('calendars', 'avatars', calendar.avatar.id, 'webp'), buffer);
      } catch (error) {
        this.logger.warn(
          `Failed to download avatar for calendar ${calendar.id}: ${error instanceof Error ? error.message : 'unknown error'}`,
        );
      }
    }
  }

  private async exportMembers(organizationId: string): Promise<string> {
    const memberships = await this.membershipRepository.find({
      where: { organization: { id: organizationId } },
      relations: ['user'],
    });

    const rows = memberships.map((m) => ({
      email: m.user.email,
      role: m.role,
      language: m.user.language || '',
    }));

    return this.csvParserService.generateCsv(MEMBER_CSV_COLUMNS.all, rows);
  }

  generateTemplateCsv(resourceType: string): { data: string; filename: string } {
    const columnsMap: Record<string, readonly string[]> = {
      invitations: INVITATION_CSV_COLUMNS.all,
      calendars: CALENDAR_CSV_COLUMNS.all,
      forms: FORM_CSV_COLUMNS.all,
      'calendar-forms': CALENDAR_FORM_CSV_COLUMNS.all,
      members: MEMBER_CSV_COLUMNS.all,
    };

    const columns = columnsMap[resourceType];
    if (!columns) {
      throw new Error(`Unknown resource type: ${resourceType}`);
    }

    const csv = this.csvParserService.generateCsv(columns, []);
    return { data: csv, filename: `${BULK_EXPORT_PREFIX}_${resourceType}_template.csv` };
  }
}
