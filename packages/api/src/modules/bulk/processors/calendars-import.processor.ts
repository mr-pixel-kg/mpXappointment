import { BadRequestException, forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueryRunner } from 'typeorm';

import { CalendarRole } from '../../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import type { StorageConfig } from '../../../config/storage.config';
import { StoragePaths } from '../../../storage/constants/storage.constants';
import { StorageService } from '../../../storage/storage.service';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { CalendarMember } from '../../calendars/entities/calendar-member.entity';
import { Media } from '../../media/entities/media.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { OrganizationQuotaService } from '../../organizations/services/organization-quota.service';
import { SlugRedirectSegment } from '../../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../../redirects/slug-redirects.service';
import { mediaPath } from '../constants/bulk.constants';
import { BulkRowResult, BulkRowStatus } from '../interfaces/bulk.interfaces';
import { MemberResolverService } from '../services/member-resolver.service';

interface CalendarRow {
  name: string;
  slug?: string;
  description?: string;
  color?: string;
  timezone?: string;
  visibility?: string;
  isActive?: string;
  owner: string;
  editors?: string;
  viewers?: string;
  avatarMediaId?: string;
  avatarUrl?: string;
}

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

@Injectable()
export class CalendarsImportProcessor {
  private readonly logger = new Logger(CalendarsImportProcessor.name);
  private readonly storageBucket: string;

  constructor(
    private readonly memberResolverService: MemberResolverService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly quotaService: OrganizationQuotaService,
    private readonly storageService: StorageService,
    private readonly configService: ConfigService,
    private readonly slugRedirectsService: SlugRedirectsService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

  async process(
    rows: CalendarRow[],
    organization: Organization,
    upsert: boolean,
    dryRun: boolean,
    queryRunner: QueryRunner,
    mediaFiles?: Map<string, Buffer>,
  ): Promise<BulkRowResult[]> {
    const results: BulkRowResult[] = [];
    const errors: string[] = [];
    const slugsSeen = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;

      if (!row.name?.trim()) {
        errors.push(`Row ${rowNum}: name is required`);
      } else if (row.name.trim().length > 100) {
        errors.push(`Row ${rowNum}: name exceeds 100 characters`);
      }

      if (!row.owner?.trim()) {
        errors.push(`Row ${rowNum}: owner is required`);
      }

      if (row.color?.trim() && !HEX_COLOR_REGEX.test(row.color.trim())) {
        errors.push(`Row ${rowNum}: invalid color format "${row.color}" (expected #RRGGBB)`);
      }

      if (row.visibility?.trim()) {
        const vis = row.visibility.trim().toLowerCase();
        if (!Object.values(CalendarVisibility).includes(vis as CalendarVisibility)) {
          errors.push(`Row ${rowNum}: invalid visibility "${row.visibility}"`);
        }
      }

      if (row.slug?.trim()) {
        const slug = row.slug.trim().toLowerCase();
        if (slugsSeen.has(slug)) {
          errors.push(`Row ${rowNum}: duplicate slug "${slug}" in CSV`);
        }
        slugsSeen.add(slug);
      }

      if (row.owner?.trim()) {
        try {
          await this.memberResolverService.resolve(
            row.owner.trim(),
            organization.id,
            `Row ${rowNum} owner`,
          );
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid owner`);
        }
      }

      if (row.editors?.trim()) {
        try {
          await this.memberResolverService.resolveMultiple(
            row.editors,
            organization.id,
            `Row ${rowNum} editors`,
          );
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid editors`);
        }
      }

      if (row.viewers?.trim()) {
        try {
          if (row.viewers.trim().toLowerCase() !== 'all') {
            await this.memberResolverService.resolveMultiple(
              row.viewers,
              organization.id,
              `Row ${rowNum} viewers`,
            );
          }
        } catch (e) {
          errors.push(e instanceof Error ? e.message : `Row ${rowNum}: invalid viewers`);
        }
      }
    }

    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }

    let newCount = 0;
    for (const row of rows) {
      if (row.slug?.trim()) {
        const existing = await queryRunner.manager.findOne(Calendar, {
          where: { organization: { id: organization.id }, slug: row.slug.trim().toLowerCase() },
        });
        if (!existing) newCount++;
      } else {
        newCount++;
      }
    }

    if (newCount > 0) {
      const canAdd = await this.quotaService.canAddCalendar(organization.id);
      if (!canAdd) {
        throw new BadRequestException(
          `Calendar quota exceeded. Cannot create ${newCount} new calendar(s).`,
        );
      }
    }

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNum = i + 2;
      const name = row.name.trim();
      const slug = row.slug?.trim().toLowerCase() || this.generateSlug(name);
      const owner = await this.memberResolverService.resolve(
        row.owner.trim(),
        organization.id,
        'owner',
      );

      const existing = await queryRunner.manager.findOne(Calendar, {
        where: { organization: { id: organization.id }, slug },
        relations: ['members', 'members.user'],
      });

      if (dryRun) {
        if (existing && !upsert) {
          results.push({
            row: rowNum,
            status: BulkRowStatus.SKIPPED,
            identifier: slug,
            resourceId: existing.id,
            reason: 'Calendar with this slug already exists',
          });
        } else {
          results.push({
            row: rowNum,
            status: existing ? BulkRowStatus.UPDATED : BulkRowStatus.CREATED,
            identifier: slug,
            resourceId: existing?.id,
          });
        }
        continue;
      }

      if (existing && upsert) {
        await queryRunner.manager.update(Calendar, existing.id, {
          name,
          description: row.description?.trim() || existing.description,
          color: row.color?.trim() || existing.color,
          timezone: row.timezone?.trim() || existing.timezone,
          visibility: row.visibility?.trim()
            ? (row.visibility.trim().toLowerCase() as CalendarVisibility)
            : existing.visibility,
          isActive: row.isActive?.trim()
            ? row.isActive.trim().toLowerCase() === 'true'
            : existing.isActive,
        });

        await this.reconcileMembers(queryRunner, existing, owner, row, organization.id);

        if (row.avatarMediaId?.trim() && mediaFiles) {
          await this.uploadAvatar(queryRunner, existing.id, row.avatarMediaId.trim(), mediaFiles);
        }

        results.push({
          row: rowNum,
          status: BulkRowStatus.UPDATED,
          identifier: slug,
          resourceId: existing.id,
        });
      } else if (existing && !upsert) {
        results.push({
          row: rowNum,
          status: BulkRowStatus.SKIPPED,
          identifier: slug,
          resourceId: existing.id,
          reason: 'Calendar with this slug already exists',
        });
      } else {
        const calendar = queryRunner.manager.create(Calendar, {
          name,
          slug,
          description: row.description?.trim() || null,
          color: row.color?.trim() || null,
          visibility: row.visibility?.trim()
            ? (row.visibility.trim().toLowerCase() as CalendarVisibility)
            : CalendarVisibility.PRIVATE,
          isActive: row.isActive?.trim() ? row.isActive.trim().toLowerCase() === 'true' : true,
          timezone: row.timezone?.trim() || 'UTC',
          organization: { id: organization.id },
        });
        const savedCalendar = await queryRunner.manager.save(Calendar, calendar);
        await this.slugRedirectsService.claimSlug(
          { segment: SlugRedirectSegment.CALENDAR, organizationId: organization.id },
          slug,
          queryRunner.manager,
        );

        await queryRunner.manager.save(
          CalendarMember,
          queryRunner.manager.create(CalendarMember, {
            calendar: savedCalendar,
            user: owner.user,
            role: CalendarRole.OWNER,
          }),
        );

        if (row.editors?.trim()) {
          const editors = await this.memberResolverService.resolveMultiple(
            row.editors,
            organization.id,
            'editors',
          );
          for (const editor of editors) {
            if (editor.user.id === owner.user.id) continue;
            await queryRunner.manager.save(
              CalendarMember,
              queryRunner.manager.create(CalendarMember, {
                calendar: savedCalendar,
                user: editor.user,
                role: CalendarRole.EDITOR,
              }),
            );
          }
        }

        if (row.viewers?.trim()) {
          await this.addViewers(
            queryRunner,
            savedCalendar,
            row.viewers,
            organization.id,
            owner.user.id,
          );
        }

        if (row.avatarMediaId?.trim() && mediaFiles) {
          await this.uploadAvatar(
            queryRunner,
            savedCalendar.id,
            row.avatarMediaId.trim(),
            mediaFiles,
          );
        }

        results.push({
          row: rowNum,
          status: BulkRowStatus.CREATED,
          identifier: slug,
          resourceId: savedCalendar.id,
        });
      }
    }

    return results;
  }

  private async reconcileMembers(
    queryRunner: QueryRunner,
    calendar: Calendar,
    owner: { user: { id: string } },
    row: CalendarRow,
    organizationId: string,
  ): Promise<void> {
    const existingOwner = calendar.members.find((m) => m.role === CalendarRole.OWNER);

    if (existingOwner && existingOwner.user.id !== owner.user.id) {
      await queryRunner.manager.update(CalendarMember, existingOwner.id, {
        user: { id: owner.user.id },
      });
    } else if (!existingOwner) {
      await queryRunner.manager.save(
        CalendarMember,
        queryRunner.manager.create(CalendarMember, {
          calendar,
          user: { id: owner.user.id },
          role: CalendarRole.OWNER,
        }),
      );
    }

    if (row.editors?.trim()) {
      const editors = await this.memberResolverService.resolveMultiple(
        row.editors,
        organizationId,
        'editors',
      );
      for (const editor of editors) {
        if (editor.user.id === owner.user.id) continue;
        const existing = calendar.members.find((m) => m.user.id === editor.user.id);
        if (!existing) {
          await queryRunner.manager.save(
            CalendarMember,
            queryRunner.manager.create(CalendarMember, {
              calendar,
              user: editor.user,
              role: CalendarRole.EDITOR,
            }),
          );
        } else if (existing.role !== CalendarRole.EDITOR) {
          await queryRunner.manager.update(CalendarMember, existing.id, {
            role: CalendarRole.EDITOR,
          });
        }
      }
    }

    if (row.viewers?.trim()) {
      await this.addViewers(queryRunner, calendar, row.viewers, organizationId, owner.user.id);
    }
  }

  private async addViewers(
    queryRunner: QueryRunner,
    calendar: Calendar,
    viewersValue: string,
    organizationId: string,
    ownerUserId: string,
  ): Promise<void> {
    let viewers: { user: { id: string } }[];

    if (viewersValue.trim().toLowerCase() === 'all') {
      const allMembers = await this.memberResolverService.resolveAllMembers(organizationId);
      viewers = allMembers.filter((m) => m.user.id !== ownerUserId);
    } else {
      const resolved = await this.memberResolverService.resolveMultiple(
        viewersValue,
        organizationId,
        'viewers',
      );
      viewers = resolved.filter((r) => r.user.id !== ownerUserId);
    }

    for (const viewer of viewers) {
      const existing = await queryRunner.manager.findOne(CalendarMember, {
        where: { calendar: { id: calendar.id }, user: { id: viewer.user.id } },
      });
      if (!existing) {
        await queryRunner.manager.save(
          CalendarMember,
          queryRunner.manager.create(CalendarMember, {
            calendar,
            user: { id: viewer.user.id },
            role: CalendarRole.VIEWER,
          }),
        );
      }
    }
  }

  private async uploadAvatar(
    queryRunner: QueryRunner,
    calendarId: string,
    avatarMediaId: string,
    mediaFiles: Map<string, Buffer>,
  ): Promise<void> {
    const mediaKey = mediaPath('calendars', 'avatars', avatarMediaId, 'webp');
    const buffer = mediaFiles.get(mediaKey);
    if (!buffer) {
      this.logger.warn(`Avatar media file not found in ZIP: ${mediaKey}`);
      return;
    }

    try {
      const filename = StoragePaths.generateTimestampedFilename('webp');
      const objectKey = StoragePaths.calendarAvatar(calendarId, filename);

      const uploadResult = await this.storageService.uploadFile(
        this.storageBucket,
        objectKey,
        buffer,
        {
          contentType: 'image/webp',
          size: buffer.length,
        },
      );

      const media = queryRunner.manager.create(Media, {
        bucket: this.storageBucket,
        key: objectKey,
        originalName: `${avatarMediaId}.webp`,
        mimeType: 'image/webp',
        size: buffer.length,
        etag: uploadResult.etag,
      });
      const savedMedia = await queryRunner.manager.save(Media, media);

      await queryRunner.manager.update(Calendar, calendarId, {
        avatar: { id: savedMedia.id },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to upload avatar for calendar ${calendarId}: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  private generateSlug(name: string): string {
    return (
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'calendar'
    );
  }
}
