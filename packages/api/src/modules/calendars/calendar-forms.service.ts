import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { FormsService } from '../forms/forms.service';
import { AttachFormDto } from './dto/attach-form.dto';
import { CalendarFormQueryDto } from './dto/calendar-form-query.dto';
import { CalendarFormResponseDto } from './dto/calendar-form-response.dto';
import { PaginatedCalendarFormResponseDto } from './dto/paginated-calendar-form-response.dto';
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
      createdAt: calendarForm.createdAt,
      updatedAt: calendarForm.updatedAt,
    };
  }

  private async generateUniqueSlug(calendarId: string, formSlug: string): Promise<string> {
    const existingSlugs = await this.calendarFormRepository
      .createQueryBuilder('cf')
      .select('cf.slug')
      .where('cf.calendarId = :calendarId', { calendarId })
      .andWhere('cf.slug LIKE :pattern', { pattern: `${formSlug}%` })
      .getRawMany<{ cf_slug: string }>();

    const slugSet = new Set(existingSlugs.map((s) => s.cf_slug));

    if (!slugSet.has(formSlug)) {
      return formSlug;
    }

    let counter = 1;
    while (slugSet.has(`${formSlug}-${counter}`)) {
      counter++;
    }

    return `${formSlug}-${counter}`;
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

    const existing = await this.calendarFormRepository.findOne({
      where: {
        calendar: { id: calendar.id },
        form: { id: form.id },
      },
    });

    if (existing) {
      throw new BadRequestException('Form is already attached to this calendar');
    }

    const slug = dto.slug || (await this.generateUniqueSlug(calendar.id, form.slug));

    const calendarForm = this.calendarFormRepository.create({
      calendar: { id: calendar.id },
      form: { id: form.id },
      slug,
      isActive: dto.isActive ?? true,
      confirmationRequired: dto.confirmationRequired ?? false,
    });

    const saved = await this.calendarFormRepository.save(calendarForm);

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

  async update(
    calendarFormId: string,
    userId: string,
    dto: UpdateCalendarFormDto,
  ): Promise<CalendarFormResponseDto> {
    const calendarForm = await this.findById(calendarFormId);
    const changes: Record<string, { old: unknown; new: unknown }> = {};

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

    if (dto.slug !== undefined) calendarForm.slug = dto.slug;
    if (dto.isActive !== undefined) calendarForm.isActive = dto.isActive;
    if (dto.confirmationRequired !== undefined)
      calendarForm.confirmationRequired = dto.confirmationRequired;

    if (Object.keys(changes).length > 0) {
      await this.calendarFormRepository.save(calendarForm);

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
