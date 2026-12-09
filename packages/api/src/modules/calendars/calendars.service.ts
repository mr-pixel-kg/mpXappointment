import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { CalendarVisibility } from '../../common/enums/calendar-visibility.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { StorageConfig } from '../../config/storage.config';
import { AVATAR_VALIDATION, StoragePaths } from '../../storage/constants/storage.constants';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationAccess, resolveEffectiveRole } from '../rbac/effective-role';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { RESERVED_CALENDAR_SLUGS } from './constants/reserved-calendar-slugs';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { TagsService } from '../tags/tags.service';
import { TagResponseDto } from '../tags/dto/tag-response.dto';
import { CalendarTag } from '../tags/entities/calendar-tag.entity';
import { CalendarMemberPreviewDto } from './dto/calendar-member-preview.dto';
import { AdminCalendarQueryDto, AdminCalendarSortField } from './dto/admin-calendar-query.dto';
import {
  AdminCalendarResponseDto,
  PaginatedAdminCalendarResponseDto,
} from './dto/admin-calendar-response.dto';
import { CalendarQueryDto, CalendarSortField } from './dto/calendar-query.dto';
import { CalendarResponseDto } from './dto/calendar-response.dto';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { PaginatedCalendarResponseDto } from './dto/paginated-calendar-response.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { Calendar } from './entities/calendar.entity';
import { CalendarForm } from './entities/calendar-form.entity';
import { CalendarMember } from './entities/calendar-member.entity';

@Injectable()
export class CalendarsService {
  private readonly logger = new Logger(CalendarsService.name);
  private readonly storageBucket: string;

  constructor(
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(CalendarMember)
    private readonly calendarMemberRepository: Repository<CalendarMember>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly organizationQuotaService: OrganizationQuotaService,
    private readonly auditService: AuditService,
    private readonly slugRedirectsService: SlugRedirectsService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly imageService: ImageService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => TagsService))
    private readonly tagsService: TagsService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

  toCalendarResponse(
    calendar: Calendar,
    role: CalendarRole | null,
    accessRole: CalendarRole | null,
    tags?: TagResponseDto[],
  ): CalendarResponseDto {
    const resolvedTags =
      tags ??
      calendar.tags?.map((ct) =>
        this.tagsService.toTagResponse(ct.tag, calendar.organization?.id ?? ''),
      ) ??
      [];

    return {
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      color: calendar.color,
      visibility: calendar.visibility,
      isActive: calendar.isActive,
      timezone: calendar.timezone,
      bufferBeforeMin: calendar.bufferBeforeMin,
      bufferAfterMin: calendar.bufferAfterMin,
      minBookingNoticeMin: calendar.minBookingNoticeMin,
      maxAdvanceBookingDays: calendar.maxAdvanceBookingDays,
      allowCancellation: calendar.allowCancellation,
      cancellationCutoffMin: calendar.cancellationCutoffMin,
      organizationId: calendar.organization?.id ?? '',
      role,
      accessRole,
      tags: resolvedTags,
      avatar: calendar.avatar
        ? {
            id: calendar.avatar.id,
            bucket: calendar.avatar.bucket,
            key: calendar.avatar.key,
            originalName: calendar.avatar.originalName,
            mimeType: calendar.avatar.mimeType,
            size: calendar.avatar.size,
            etag: calendar.avatar.etag,
            url: calendar.avatar.url,
            createdAt: calendar.avatar.createdAt,
            updatedAt: calendar.avatar.updatedAt,
          }
        : null,
      createdAt: calendar.createdAt,
      updatedAt: calendar.updatedAt,
    };
  }

  private assertSlugNotReserved(slug: string): void {
    if (RESERVED_CALENDAR_SLUGS.includes(slug)) {
      throw new BadRequestException('This slug is reserved');
    }
  }

  private async generateUniqueSlug(organizationId: string, name: string): Promise<string> {
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug || 'calendar';
    let counter = 1;

    while (
      RESERVED_CALENDAR_SLUGS.includes(slug) ||
      (await this.calendarRepository.findOne({
        where: { organization: { id: organizationId }, slug },
      }))
    ) {
      slug = `${baseSlug || 'calendar'}-${counter}`;
      counter++;
    }

    return slug;
  }

  async create(
    organizationId: string,
    userId: string,
    dto: CreateCalendarDto,
  ): Promise<CalendarResponseDto> {
    const canAdd = await this.organizationQuotaService.canAddCalendar(organizationId);
    if (!canAdd) {
      throw new ForbiddenException('Calendar quota exceeded');
    }

    if (dto.slug) {
      this.assertSlugNotReserved(dto.slug);
    }

    const slug = dto.slug || (await this.generateUniqueSlug(organizationId, dto.name));

    const queryRunner = this.calendarRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let savedCalendar: Calendar;

    try {
      const calendar = queryRunner.manager.create(Calendar, {
        name: dto.name,
        slug,
        description: dto.description || null,
        color: dto.color || null,
        visibility: dto.visibility || CalendarVisibility.PRIVATE,
        isActive: dto.isActive ?? true,
        timezone: dto.timezone || 'UTC',
        bufferBeforeMin: dto.bufferBeforeMin ?? 0,
        bufferAfterMin: dto.bufferAfterMin ?? 0,
        minBookingNoticeMin: dto.minBookingNoticeMin ?? 0,
        maxAdvanceBookingDays: dto.maxAdvanceBookingDays ?? null,
        allowCancellation: dto.allowCancellation ?? true,
        cancellationCutoffMin: dto.cancellationCutoffMin ?? null,
        organization: { id: organizationId },
      });
      savedCalendar = await queryRunner.manager.save(calendar);
      await this.slugRedirectsService.claimSlug(
        { segment: SlugRedirectSegment.CALENDAR, organizationId },
        slug,
        queryRunner.manager,
      );

      const calendarMember = queryRunner.manager.create(CalendarMember, {
        calendar: { id: savedCalendar.id },
        user: { id: userId },
        role: CalendarRole.OWNER,
      });
      await queryRunner.manager.save(calendarMember);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    if (dto.tagIds?.length) {
      await this.tagsService.syncCalendarTags(savedCalendar.id, organizationId, dto.tagIds);
    }

    this.logger.debug(`Calendar created: ${savedCalendar.id} in org: ${organizationId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.CREATED,
      resourceType: 'calendar',
      resourceId: savedCalendar.id,
      resourceName: savedCalendar.name,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        visibility: savedCalendar.visibility,
      },
    });

    return {
      id: savedCalendar.id,
      name: savedCalendar.name,
      slug: savedCalendar.slug,
      description: savedCalendar.description,
      color: savedCalendar.color,
      visibility: savedCalendar.visibility,
      isActive: savedCalendar.isActive,
      timezone: savedCalendar.timezone,
      organizationId,
      role: CalendarRole.OWNER,
      accessRole: CalendarRole.OWNER,
      avatar: null,
      bufferBeforeMin: savedCalendar.bufferBeforeMin,
      bufferAfterMin: savedCalendar.bufferAfterMin,
      minBookingNoticeMin: savedCalendar.minBookingNoticeMin,
      maxAdvanceBookingDays: savedCalendar.maxAdvanceBookingDays,
      allowCancellation: savedCalendar.allowCancellation,
      cancellationCutoffMin: savedCalendar.cancellationCutoffMin,
      createdAt: savedCalendar.createdAt,
      updatedAt: savedCalendar.updatedAt,
    };
  }

  async findById(calendarId: string): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['organization', 'avatar', 'tags', 'tags.tag'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }

  async findBySlug(organizationId: string, slug: string): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { organization: { id: organizationId }, slug },
      relations: ['organization', 'avatar', 'tags', 'tags.tag'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }

  async findAllAdmin(query: AdminCalendarQueryDto): Promise<PaginatedAdminCalendarResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      organizationId,
      visibility,
      isActive,
      createdFrom,
      createdTo,
      sortBy = AdminCalendarSortField.CREATED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.calendarRepository
      .createQueryBuilder('calendar')
      .leftJoinAndSelect('calendar.organization', 'organization')
      .leftJoinAndSelect('calendar.avatar', 'avatar');

    if (organizationId) {
      queryBuilder.andWhere('calendar.organizationId = :organizationId', { organizationId });
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(calendar.name) LIKE :search OR LOWER(calendar.slug) LIKE :search)',
        { search: searchTerm },
      );
    }

    if (visibility) {
      queryBuilder.andWhere('calendar.visibility = :visibility', { visibility });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('calendar.isActive = :isActive', { isActive });
    }

    if (createdFrom) {
      queryBuilder.andWhere('calendar.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
    }

    if (createdTo) {
      queryBuilder.andWhere('calendar.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case AdminCalendarSortField.NAME:
        queryBuilder.orderBy('calendar.name', sortOrderValue);
        break;
      case AdminCalendarSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('calendar.createdAt', sortOrderValue);
        break;
    }

    const result = await paginate<Calendar>(queryBuilder, { page, limit });

    const calendarIds = result.items.map((c) => c.id);

    const memberCounts =
      calendarIds.length > 0
        ? await this.calendarMemberRepository
            .createQueryBuilder('member')
            .select('member.calendarId', 'calendarId')
            .addSelect('COUNT(member.id)', 'count')
            .where('member.calendarId IN (:...calendarIds)', { calendarIds })
            .groupBy('member.calendarId')
            .getRawMany<{ calendarId: string; count: string }>()
        : [];

    const memberCountMap = new Map(memberCounts.map((m) => [m.calendarId, Number(m.count)]));

    const tagsByCalendar = await this.tagsService.loadCalendarTags(calendarIds);

    const items: AdminCalendarResponseDto[] = result.items.map((calendar) => ({
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      color: calendar.color,
      visibility: calendar.visibility,
      isActive: calendar.isActive,
      timezone: calendar.timezone,
      organizationId: calendar.organization?.id ?? '',
      organizationName: calendar.organization?.name ?? '',
      organizationSlug: calendar.organization?.slug ?? '',
      avatar: calendar.avatar
        ? {
            id: calendar.avatar.id,
            bucket: calendar.avatar.bucket,
            key: calendar.avatar.key,
            originalName: calendar.avatar.originalName,
            mimeType: calendar.avatar.mimeType,
            size: calendar.avatar.size,
            etag: calendar.avatar.etag,
            url: calendar.avatar.url,
            createdAt: calendar.avatar.createdAt,
            updatedAt: calendar.avatar.updatedAt,
          }
        : null,
      tags: tagsByCalendar.get(calendar.id) ?? [],
      memberCount: memberCountMap.get(calendar.id) ?? 0,
      createdAt: calendar.createdAt,
      updatedAt: calendar.updatedAt,
    }));

    return {
      items,
      meta: result.meta,
    };
  }

  private async countPromotedLinks(calendarIds: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (!calendarIds.length) return counts;

    const rows = await this.calendarFormRepository
      .createQueryBuilder('calendarForm')
      .innerJoin('calendarForm.calendar', 'calendar')
      .innerJoin('calendarForm.form', 'form')
      .select('calendar.id', 'calendarId')
      .addSelect('COUNT(*)', 'count')
      .where('calendar.id IN (:...calendarIds)', { calendarIds })
      .andWhere('calendarForm.isPromoted = true')
      .andWhere('calendarForm.isActive = true')
      .andWhere('calendar.isActive = true')
      .andWhere('form.isActive = true')
      .groupBy('calendar.id')
      .getRawMany<{ calendarId: string; count: string }>();

    for (const row of rows) {
      counts.set(row.calendarId, Number(row.count));
    }
    return counts;
  }

  async findByOrganizationPaginated(
    organizationId: string,
    userId: string,
    access: OrganizationAccess,
    query: CalendarQueryDto,
  ): Promise<PaginatedCalendarResponseDto> {
    const {
      page = 1,
      limit = 20,
      sort = CalendarSortField.NAME,
      order = SortOrder.ASC,
      search,
      visibility,
      isActive,
      role,
      tagIds,
    } = query;

    const queryBuilder = this.calendarRepository
      .createQueryBuilder('calendar')
      .leftJoinAndSelect('calendar.avatar', 'avatar')
      .where('calendar.organizationId = :organizationId', { organizationId });

    if (visibility) {
      queryBuilder.andWhere('calendar.visibility = :visibility', { visibility });
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere('LOWER(calendar.name) LIKE :search', { search: searchTerm });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('calendar.isActive = :isActive', { isActive });
    }

    if (role) {
      queryBuilder.andWhere(
        `calendar.id IN (
          SELECT cm2."calendarId" FROM calendar_members cm2
          WHERE cm2."userId" = :userId AND cm2.role = :role
        )`,
        { userId, role },
      );
    }

    if (tagIds?.length) {
      queryBuilder.innerJoin(
        CalendarTag,
        'ct',
        'ct."calendarId" = calendar.id AND ct."tagId" IN (:...tagIds)',
        { tagIds },
      );
    }

    queryBuilder
      .leftJoin('calendar_tags', 'gtc', 'gtc."calendarId" = calendar.id')
      .leftJoin('tags', 'gt', 'gt.id = gtc."tagId" AND gt."isGroup" = true')
      .addSelect('MIN(gt.position)', 'minGroupPosition')
      .groupBy('calendar.id')
      .addGroupBy('avatar.id');

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy('MIN(gt.position)', 'ASC', 'NULLS FIRST').addOrderBy(sortField, sortOrder);

    const result = await paginate<Calendar>(queryBuilder, { page, limit });

    const calendarIds = result.items.map((c) => c.id);

    const allMembers = calendarIds.length
      ? await this.calendarMemberRepository
          .createQueryBuilder('member')
          .leftJoinAndSelect('member.calendar', 'calendar')
          .leftJoinAndSelect('member.user', 'user')
          .leftJoinAndSelect('user.avatar', 'avatar')
          .where('member.calendarId IN (:...calendarIds)', { calendarIds })
          .orderBy('member.createdAt', 'ASC')
          .getMany()
      : [];

    const roleMap = new Map<string, CalendarRole>();
    for (const member of allMembers) {
      if (member.user?.id === userId && member.calendar?.id) {
        roleMap.set(member.calendar.id, member.role);
      }
    }

    const membersByCalendar = new Map<string, CalendarMemberPreviewDto[]>();
    for (const member of allMembers) {
      const calendarId = member.calendar?.id;
      if (!calendarId) continue;

      const list = membersByCalendar.get(calendarId) || [];
      if (list.length < 5) {
        list.push({
          id: member.id,
          role: member.role,
          user: {
            id: member.user.id,
            firstName: member.user.firstName || '',
            lastName: member.user.lastName || '',
            avatar: member.user.avatar ? { url: member.user.avatar.url } : null,
          },
        });
        membersByCalendar.set(calendarId, list);
      }
    }

    const tagsByCalendar = await this.tagsService.loadCalendarTags(calendarIds);
    const promotedCounts = await this.countPromotedLinks(calendarIds);

    const items: CalendarResponseDto[] = result.items.map((calendar) => ({
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      color: calendar.color,
      visibility: calendar.visibility,
      isActive: calendar.isActive,
      timezone: calendar.timezone,
      bufferBeforeMin: calendar.bufferBeforeMin,
      bufferAfterMin: calendar.bufferAfterMin,
      minBookingNoticeMin: calendar.minBookingNoticeMin,
      maxAdvanceBookingDays: calendar.maxAdvanceBookingDays,
      allowCancellation: calendar.allowCancellation,
      cancellationCutoffMin: calendar.cancellationCutoffMin,
      organizationId,
      role: roleMap.get(calendar.id) ?? null,
      accessRole: resolveEffectiveRole(CalendarRole, {
        isGlobalAdmin: access.isGlobalAdmin,
        memberRole: roleMap.get(calendar.id) ?? null,
        orgRole: access.orgRole,
        orgVisible: calendar.visibility === CalendarVisibility.ORGANIZATION,
      }),
      tags: tagsByCalendar.get(calendar.id) || [],
      members: membersByCalendar.get(calendar.id) || [],
      promotedLinkCount: promotedCounts.get(calendar.id) ?? 0,
      avatar: calendar.avatar
        ? {
            id: calendar.avatar.id,
            bucket: calendar.avatar.bucket,
            key: calendar.avatar.key,
            originalName: calendar.avatar.originalName,
            mimeType: calendar.avatar.mimeType,
            size: calendar.avatar.size,
            etag: calendar.avatar.etag,
            url: calendar.avatar.url,
            createdAt: calendar.avatar.createdAt,
            updatedAt: calendar.avatar.updatedAt,
          }
        : null,
      createdAt: calendar.createdAt,
      updatedAt: calendar.updatedAt,
    }));

    return {
      items,
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async update(
    calendar: Calendar,
    calendarMember: CalendarMember | null,
    accessRole: CalendarRole | null,
    userId: string,
    dto: UpdateCalendarDto,
  ): Promise<CalendarResponseDto> {
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.name && dto.name !== calendar.name) {
      changes.name = { old: calendar.name, new: dto.name };
    }
    if (dto.slug && dto.slug !== calendar.slug) {
      this.assertSlugNotReserved(dto.slug);
      changes.slug = { old: calendar.slug, new: dto.slug };
    }
    if (dto.description !== undefined && dto.description !== calendar.description) {
      changes.description = { old: calendar.description, new: dto.description };
    }
    if (dto.color !== undefined && dto.color !== calendar.color) {
      changes.color = { old: calendar.color, new: dto.color };
    }
    if (dto.visibility && dto.visibility !== calendar.visibility) {
      if (accessRole !== CalendarRole.OWNER) {
        throw new ForbiddenException('Only the calendar owner can change visibility');
      }
      changes.visibility = { old: calendar.visibility, new: dto.visibility };
    }
    if (dto.timezone && dto.timezone !== calendar.timezone) {
      changes.timezone = { old: calendar.timezone, new: dto.timezone };
    }

    const { tagIds, ...calendarUpdate } = dto;
    const cleanUpdate = Object.fromEntries(
      Object.entries(calendarUpdate).filter(([, v]) => v !== undefined),
    );
    await this.calendarRepository.manager.transaction(async (manager) => {
      const calendars = manager.getRepository(Calendar);
      await calendars.update(calendar.id, cleanUpdate);
      if (changes.slug && dto.slug) {
        const organizationId =
          calendar.organization?.id ??
          (
            await calendars.findOne({
              where: { id: calendar.id },
              relations: { organization: true },
            })
          )?.organization.id;
        if (!organizationId) {
          throw new NotFoundException('Calendar not found');
        }
        await this.slugRedirectsService.recordSlugChange(
          { segment: SlugRedirectSegment.CALENDAR, organizationId, calendarId: calendar.id },
          calendar.slug,
          dto.slug,
          manager,
        );
      }
    });

    if (tagIds !== undefined) {
      await this.tagsService.syncCalendarTags(calendar.id, calendar.organization?.id ?? '', tagIds);
    }

    this.logger.debug(`Calendar updated: ${calendar.id}`);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.CALENDAR.UPDATED,
        resourceType: 'calendar',
        resourceId: calendar.id,
        resourceName: calendar.name,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    const updatedCalendar = await this.findById(calendar.id);

    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null, accessRole);
  }

  async delete(calendar: Calendar, userId: string): Promise<void> {
    await this.calendarRepository.delete(calendar.id);

    this.logger.debug(`Calendar deleted: ${calendar.id}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.DELETED,
      resourceType: 'calendar',
      resourceId: calendar.id,
      resourceName: calendar.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId: calendar.organization?.id },
    });
  }

  private getSortField(sort: CalendarSortField): string {
    switch (sort) {
      case CalendarSortField.CREATED_AT:
        return 'calendar.createdAt';
      case CalendarSortField.UPDATED_AT:
        return 'calendar.updatedAt';
      case CalendarSortField.NAME:
      default:
        return 'calendar.name';
    }
  }

  async uploadAvatar(
    calendarId: string,
    calendarMember: CalendarMember | null,
    accessRole: CalendarRole | null,
    file: Express.Multer.File,
  ): Promise<CalendarResponseDto> {
    const calendar = await this.findById(calendarId);
    const oldAvatar = calendar.avatar;

    const processedImage = await this.imageService.processSquareImage(
      file.buffer,
      AVATAR_VALIDATION,
    );
    const filename = StoragePaths.generateTimestampedFilename(processedImage.extension);
    const objectKey = StoragePaths.calendarAvatar(calendarId, filename);

    const uploadResult = await this.storageService.uploadFile(
      this.storageBucket,
      objectKey,
      processedImage.buffer,
      {
        contentType: processedImage.mimeType,
        size: processedImage.buffer.length,
      },
    );

    const mediaInput: CreateMediaInput = {
      bucket: this.storageBucket,
      key: objectKey,
      originalName: file.originalname,
      mimeType: processedImage.mimeType,
      size: processedImage.buffer.length,
      etag: uploadResult.etag,
    };

    calendar.avatar = await this.mediaService.create(mediaInput);
    const updatedCalendar = await this.calendarRepository.save(calendar);

    if (oldAvatar) {
      await this.mediaService.softDelete(oldAvatar.id);
    }

    this.logger.debug(`Avatar updated for calendar ${calendarId}`);

    this.auditService.log({
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.AVATAR_UPLOADED,
      resourceType: 'calendar',
      resourceId: calendarId,
      resourceName: calendar.name,
      status: AuditStatus.SUCCESS,
      changes: {
        avatarId: { old: oldAvatar?.id ?? null, new: calendar.avatar.id },
        avatarUrl: {
          old: oldAvatar ? this.mediaService.getUrl(oldAvatar) : null,
          new: this.mediaService.getUrl(calendar.avatar),
        },
      },
    });

    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null, accessRole);
  }

  async deleteAvatar(
    calendarId: string,
    calendarMember: CalendarMember | null,
    accessRole: CalendarRole | null,
  ): Promise<CalendarResponseDto> {
    const calendar = await this.findById(calendarId);

    if (!calendar.avatar) {
      throw new NotFoundException('Calendar does not have an avatar');
    }

    const oldAvatar = calendar.avatar;
    const oldAvatarUrl = this.mediaService.getUrl(oldAvatar);

    calendar.avatar = null;
    const updatedCalendar = await this.calendarRepository.save(calendar);

    await this.mediaService.softDelete(oldAvatar.id);

    this.logger.debug(`Avatar deleted for calendar ${calendarId}`);

    this.auditService.log({
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.AVATAR_DELETED,
      resourceType: 'calendar',
      resourceId: calendarId,
      resourceName: calendar.name,
      status: AuditStatus.SUCCESS,
      changes: {
        avatarId: { old: oldAvatar.id, new: null },
        avatarUrl: { old: oldAvatarUrl, new: null },
      },
    });

    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null, accessRole);
  }
}
