import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { FormsService } from '../forms/forms.service';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { AttachFormDto } from './dto/attach-form.dto';
import { CalendarFormQueryDto } from './dto/calendar-form-query.dto';
import { CalendarFormResponseDto } from './dto/calendar-form-response.dto';
import { PaginatedCalendarFormResponseDto } from './dto/paginated-calendar-form-response.dto';
import { PromotedLinkResponseDto } from './dto/promoted-link-response.dto';
import { UpdateCalendarFormDto } from './dto/update-calendar-form.dto';
import { Calendar } from './entities/calendar.entity';
import { CalendarForm } from './entities/calendar-form.entity';

@Injectable()
export class CalendarFormsService {
  private readonly logger = new Logger(CalendarFormsService.name);

  constructor(
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    private readonly formsService: FormsService,
    private readonly auditService: AuditService,
    private readonly slugRedirectsService: SlugRedirectsService,
  ) {}

  toResponse(calendarForm: CalendarForm): CalendarFormResponseDto {
    return {
      id: calendarForm.id,
      calendarId: calendarForm.calendar?.id ?? '',
      form: {
        id: calendarForm.form.id,
        name: calendarForm.form.name,
        slug: calendarForm.form.slug,
        description: calendarForm.form.description,
        isActive: calendarForm.form.isActive,
        faviconUrl: calendarForm.form.favicon?.url ?? null,
      },
      slug: calendarForm.slug,
      isActive: calendarForm.isActive,
      confirmationRequired: calendarForm.confirmationRequired,
      isPromoted: calendarForm.isPromoted,
      bufferBeforeMin: calendarForm.bufferBeforeMin,
      bufferAfterMin: calendarForm.bufferAfterMin,
      minBookingNoticeMin: calendarForm.minBookingNoticeMin,
      maxAdvanceBookingDays: calendarForm.maxAdvanceBookingDays,
      allowCancellation: calendarForm.allowCancellation,
      cancellationCutoffMin: calendarForm.cancellationCutoffMin,
      createdAt: calendarForm.createdAt,
      updatedAt: calendarForm.updatedAt,
    };
  }

  private async assertSlugAvailable(calendarId: string, slug: string): Promise<void> {
    const existing = await this.calendarFormRepository.findOne({
      where: { calendar: { id: calendarId }, slug },
    });

    if (existing) {
      throw new BadRequestException('Slug is already in use for this calendar');
    }
  }

  async attachForm(
    calendar: Calendar,
    userId: string,
    dto: AttachFormDto,
  ): Promise<CalendarFormResponseDto> {
    const form = await this.formsService.findById(dto.formId);

    if (form.organization.id !== calendar.organization.id) {
      throw new BadRequestException('Form must belong to the same organization as the calendar');
    }

    const slug = dto.slug || form.slug;

    await this.assertSlugAvailable(calendar.id, slug);

    const calendarForm = this.calendarFormRepository.create({
      calendar: { id: calendar.id },
      form: { id: form.id },
      slug,
      isActive: dto.isActive ?? true,
      confirmationRequired: dto.confirmationRequired ?? false,
      isPromoted: dto.isPromoted ?? false,
      bufferBeforeMin: dto.bufferBeforeMin ?? null,
      bufferAfterMin: dto.bufferAfterMin ?? null,
      minBookingNoticeMin: dto.minBookingNoticeMin ?? null,
      maxAdvanceBookingDays: dto.maxAdvanceBookingDays ?? null,
      allowCancellation: dto.allowCancellation ?? null,
      cancellationCutoffMin: dto.cancellationCutoffMin ?? null,
    });

    const saved = await this.calendarFormRepository.manager.transaction(async (manager) => {
      const savedCalendarForm = await manager.getRepository(CalendarForm).save(calendarForm);
      await this.slugRedirectsService.claimSlug(
        {
          segment: SlugRedirectSegment.BOOKING_FORM,
          organizationId: calendar.organization.id,
          calendarId: calendar.id,
        },
        slug,
        manager,
      );
      return savedCalendarForm;
    });

    this.logger.debug(`Form ${form.id} attached to calendar ${calendar.id}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_FORM.ATTACHED,
      resourceType: 'calendar_form',
      resourceId: saved.id,
      resourceName: `${calendar.name} - ${form.name}`,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId: calendar.id,
        formId: form.id,
        slug,
      },
    });

    const result = await this.findById(saved.id);
    return this.toResponse(result);
  }

  async findById(calendarFormId: string): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar', 'calendar.organization', 'form'],
    });

    if (!calendarForm) {
      throw new NotFoundException('Calendar form not found');
    }

    return calendarForm;
  }

  async findByCalendarPaginated(
    calendarId: string,
    query: CalendarFormQueryDto,
  ): Promise<PaginatedCalendarFormResponseDto> {
    const { page = 1, limit = 20, isActive } = query;

    const queryBuilder = this.calendarFormRepository
      .createQueryBuilder('calendarForm')
      .leftJoinAndSelect('calendarForm.form', 'form')
      .leftJoinAndSelect('form.favicon', 'favicon')
      .leftJoinAndSelect('calendarForm.calendar', 'calendar')
      .where('calendarForm.calendarId = :calendarId', { calendarId });

    if (isActive !== undefined) {
      queryBuilder.andWhere('calendarForm.isActive = :isActive', { isActive });
    }

    queryBuilder.orderBy('calendarForm.createdAt', 'DESC');

    const result = await paginate<CalendarForm>(queryBuilder, { page, limit });

    return {
      items: result.items.map((cf) => this.toResponse(cf)),
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async findPromotedByCalendar(
    organizationId: string,
    calendarId: string,
  ): Promise<PromotedLinkResponseDto[]> {
    const calendarForms = await this.calendarFormRepository
      .createQueryBuilder('calendarForm')
      .innerJoinAndSelect('calendarForm.calendar', 'calendar')
      .innerJoinAndSelect('calendar.organization', 'organization')
      .innerJoinAndSelect('calendarForm.form', 'form')
      .leftJoinAndSelect('form.favicon', 'favicon')
      .where('calendar.id = :calendarId', { calendarId })
      .andWhere('organization.id = :organizationId', { organizationId })
      .andWhere('calendarForm.isPromoted = true')
      .andWhere('calendarForm.isActive = true')
      .andWhere('calendar.isActive = true')
      .andWhere('form.isActive = true')
      .orderBy('form.name', 'ASC')
      .getMany();

    return calendarForms.map((cf) => ({
      id: cf.id,
      slug: cf.slug,
      calendarSlug: cf.calendar.slug,
      organizationSlug: cf.calendar.organization.slug,
      form: {
        name: cf.form.name,
        description: cf.form.description,
        faviconUrl: cf.form.favicon?.url ?? null,
      },
    }));
  }

  async update(
    calendarFormId: string,
    userId: string,
    dto: UpdateCalendarFormDto,
  ): Promise<CalendarFormResponseDto> {
    const calendarForm = await this.findById(calendarFormId);
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    const previousSlug = calendarForm.slug;

    if (dto.slug && dto.slug !== calendarForm.slug) {
      const existing = await this.calendarFormRepository.findOne({
        where: {
          calendar: { id: calendarForm.calendar.id },
          slug: dto.slug,
        },
      });

      if (existing && existing.id !== calendarFormId) {
        throw new BadRequestException('Slug is already in use for this calendar');
      }

      changes.slug = { old: calendarForm.slug, new: dto.slug };
    }

    if (dto.isActive !== undefined && dto.isActive !== calendarForm.isActive) {
      changes.isActive = { old: calendarForm.isActive, new: dto.isActive };
    }

    if (
      dto.confirmationRequired !== undefined &&
      dto.confirmationRequired !== calendarForm.confirmationRequired
    ) {
      changes.confirmationRequired = {
        old: calendarForm.confirmationRequired,
        new: dto.confirmationRequired,
      };
    }

    if (dto.isPromoted !== undefined && dto.isPromoted !== calendarForm.isPromoted) {
      changes.isPromoted = { old: calendarForm.isPromoted, new: dto.isPromoted };
    }

    if (dto.slug !== undefined) calendarForm.slug = dto.slug;
    if (dto.isActive !== undefined) calendarForm.isActive = dto.isActive;
    if (dto.confirmationRequired !== undefined)
      calendarForm.confirmationRequired = dto.confirmationRequired;
    if (dto.isPromoted !== undefined) calendarForm.isPromoted = dto.isPromoted;

    const policyFields = [
      'bufferBeforeMin',
      'bufferAfterMin',
      'minBookingNoticeMin',
      'maxAdvanceBookingDays',
      'allowCancellation',
      'cancellationCutoffMin',
    ] as const;
    for (const field of policyFields) {
      if (dto[field] !== undefined && dto[field] !== calendarForm[field]) {
        changes[field] = { old: calendarForm[field], new: dto[field] };
        (calendarForm as unknown as Record<string, unknown>)[field] = dto[field];
      }
    }

    if (Object.keys(changes).length > 0) {
      await this.calendarFormRepository.manager.transaction(async (manager) => {
        await manager.getRepository(CalendarForm).save(calendarForm);
        if (changes.slug) {
          await this.slugRedirectsService.recordSlugChange(
            {
              segment: SlugRedirectSegment.BOOKING_FORM,
              organizationId: calendarForm.calendar.organization.id,
              calendarId: calendarForm.calendar.id,
              calendarFormId: calendarForm.id,
            },
            previousSlug,
            calendarForm.slug,
            manager,
          );
        }
      });

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.CALENDAR_FORM.UPDATED,
        resourceType: 'calendar_form',
        resourceId: calendarFormId,
        resourceName: `${calendarForm.calendar.name} - ${calendarForm.form.name}`,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    const updated = await this.findById(calendarFormId);
    return this.toResponse(updated);
  }

  async detach(calendarFormId: string, userId: string): Promise<void> {
    const calendarForm = await this.findById(calendarFormId);

    await this.calendarFormRepository.delete(calendarFormId);

    this.logger.debug(`Form detached from calendar: ${calendarFormId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR_FORM.DETACHED,
      resourceType: 'calendar_form',
      resourceId: calendarFormId,
      resourceName: `${calendarForm.calendar.name} - ${calendarForm.form.name}`,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId: calendarForm.calendar.id,
        formId: calendarForm.form.id,
      },
    });
  }
}
