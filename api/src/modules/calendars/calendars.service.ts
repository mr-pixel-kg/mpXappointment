import {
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
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { CalendarMemberPreviewDto } from './dto/calendar-member-preview.dto';
import { CalendarQueryDto, CalendarSortField } from './dto/calendar-query.dto';
import { CalendarResponseDto } from './dto/calendar-response.dto';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { PaginatedCalendarResponseDto } from './dto/paginated-calendar-response.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { Calendar } from './entities/calendar.entity';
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
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly organizationQuotaService: OrganizationQuotaService,
    private readonly auditService: AuditService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly imageService: ImageService,
    private readonly configService: ConfigService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

  toCalendarResponse(calendar: Calendar, role: CalendarRole | null): CalendarResponseDto {
    return {
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      color: calendar.color,
      visibility: calendar.visibility,
      isActive: calendar.isActive,
      timezone: calendar.timezone,
      organizationId: calendar.organization?.id ?? '',
      role,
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

  private async generateUniqueSlug(organizationId: string, name: string): Promise<string> {
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug || 'calendar';
    let counter = 1;

    while (
      await this.calendarRepository.findOne({
        where: { organization: { id: organizationId }, slug },
      })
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
        organization: { id: organizationId },
      });
      savedCalendar = await queryRunner.manager.save(calendar);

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
      avatar: null,
      createdAt: savedCalendar.createdAt,
      updatedAt: savedCalendar.updatedAt,
    };
  }

  async findById(calendarId: string): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['organization', 'avatar'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }

  async findBySlug(organizationId: string, slug: string): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { organization: { id: organizationId }, slug },
      relations: ['organization', 'avatar'],
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }

  async findByOrganizationPaginated(
    organizationId: string,
    userId: string,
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
    } = query;

    const memberCalendarsSubquery = this.calendarMemberRepository
      .createQueryBuilder('cm')
      .select('cm.calendarId')
      .where('cm.userId = :userId');

    const queryBuilder = this.calendarRepository
      .createQueryBuilder('calendar')
      .leftJoinAndSelect('calendar.avatar', 'avatar')
      .where('calendar.organizationId = :organizationId', { organizationId })
      .andWhere(
        `(calendar.id IN (${memberCalendarsSubquery.getQuery()}) OR calendar.visibility = :orgVisibility)`,
        { userId, orgVisibility: CalendarVisibility.ORGANIZATION },
      )
      .setParameter('userId', userId);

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
          WHERE cm2."userId" = :userId AND cm2.role = :role AND cm2."deletedAt" IS NULL
        )`,
        { role },
      );
    }

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    const result = await paginate<Calendar>(queryBuilder, { page, limit });

    const calendarIds = result.items.map((c) => c.id);

    const membershipsWithCalendarId = calendarIds.length
      ? await this.calendarMemberRepository
          .createQueryBuilder('member')
          .select(['member.id', 'member.role', 'member.calendarId'])
          .where('member.userId = :userId', { userId })
          .andWhere('member.calendarId IN (:...calendarIds)', { calendarIds })
          .getRawMany<{ member_calendarId: string; member_role: CalendarRole }>()
      : [];

    const roleMap = new Map(
      membershipsWithCalendarId.map((m) => [m.member_calendarId, m.member_role]),
    );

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

    const items: CalendarResponseDto[] = result.items.map((calendar) => ({
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      description: calendar.description,
      color: calendar.color,
      visibility: calendar.visibility,
      isActive: calendar.isActive,
      timezone: calendar.timezone,
      organizationId,
      role: (roleMap.get(calendar.id) as CalendarRole) || null,
      members: membersByCalendar.get(calendar.id) || [],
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
    userId: string,
    dto: UpdateCalendarDto,
  ): Promise<CalendarResponseDto> {
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.name && dto.name !== calendar.name) {
      changes.name = { old: calendar.name, new: dto.name };
    }
    if (dto.slug && dto.slug !== calendar.slug) {
      changes.slug = { old: calendar.slug, new: dto.slug };
    }
    if (dto.description !== undefined && dto.description !== calendar.description) {
      changes.description = { old: calendar.description, new: dto.description };
    }
    if (dto.color !== undefined && dto.color !== calendar.color) {
      changes.color = { old: calendar.color, new: dto.color };
    }
    if (dto.visibility && dto.visibility !== calendar.visibility) {
      if (calendarMember?.role !== CalendarRole.OWNER) {
        throw new ForbiddenException('Only the calendar owner can change visibility');
      }
      changes.visibility = { old: calendar.visibility, new: dto.visibility };
    }
    if (dto.timezone && dto.timezone !== calendar.timezone) {
      changes.timezone = { old: calendar.timezone, new: dto.timezone };
    }

    await this.calendarRepository.update(calendar.id, dto);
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
    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null);
  }

  async delete(calendar: Calendar, userId: string): Promise<void> {
    const queryRunner = this.calendarRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.softDelete(CalendarMember, { calendar: { id: calendar.id } });
      await queryRunner.manager.softDelete(Calendar, calendar.id);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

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

    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null);
  }

  async deleteAvatar(
    calendarId: string,
    calendarMember: CalendarMember | null,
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

    return this.toCalendarResponse(updatedCalendar, calendarMember?.role ?? null);
  }
}
