import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  EntityManager,
  FindOptionsWhere,
  IsNull,
  QueryFailedError,
  Repository,
} from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { Form } from '../forms/entities/form.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { CreateSlugRedirectDto } from './dto/create-slug-redirect.dto';
import { SlugRedirectQueryDto } from './dto/slug-redirect-query.dto';
import {
  PaginatedSlugRedirectResponseDto,
  SlugRedirectResponseDto,
  SlugRedirectTargetDto,
  SlugRedirectTargetType,
} from './dto/slug-redirect-response.dto';
import { UpdateSlugRedirectDto } from './dto/update-slug-redirect.dto';
import {
  SlugRedirect,
  SlugRedirectOrigin,
  SlugRedirectSegment,
} from './entities/slug-redirect.entity';

const UNIQUE_VIOLATION = '23505';

export type SlugNamespace =
  | { segment: SlugRedirectSegment.ORGANIZATION }
  | { segment: SlugRedirectSegment.CALENDAR; organizationId: string }
  | { segment: SlugRedirectSegment.BOOKING_FORM; organizationId: string; calendarId?: string };

export type SlugRedirectRule =
  | { segment: SlugRedirectSegment.ORGANIZATION; organizationId: string }
  | { segment: SlugRedirectSegment.CALENDAR; organizationId: string; calendarId: string }
  | {
      segment: SlugRedirectSegment.BOOKING_FORM;
      organizationId: string;
      calendarId: string;
      calendarFormId: string;
    }
  | { segment: SlugRedirectSegment.BOOKING_FORM; organizationId: string; formId: string };

@Injectable()
export class SlugRedirectsService {
  private readonly logger = new Logger(SlugRedirectsService.name);

  constructor(
    @InjectRepository(SlugRedirect)
    private readonly redirectRepository: Repository<SlugRedirect>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    private readonly auditService: AuditService,
  ) {}

  private redirects(manager?: EntityManager): Repository<SlugRedirect> {
    return manager ? manager.getRepository(SlugRedirect) : this.redirectRepository;
  }

  private namespaceWhere(
    namespace: SlugNamespace,
    sourceSlug: string,
  ): FindOptionsWhere<SlugRedirect> {
    switch (namespace.segment) {
      case SlugRedirectSegment.ORGANIZATION:
        return { segment: namespace.segment, sourceSlug };
      case SlugRedirectSegment.CALENDAR:
        return {
          segment: namespace.segment,
          sourceSlug,
          organization: { id: namespace.organizationId },
        };
      case SlugRedirectSegment.BOOKING_FORM:
        return namespace.calendarId
          ? {
              segment: namespace.segment,
              sourceSlug,
              scopeCalendar: { id: namespace.calendarId },
            }
          : {
              segment: namespace.segment,
              sourceSlug,
              organization: { id: namespace.organizationId },
              scopeCalendar: IsNull(),
            };
    }
  }

  private ruleColumns(rule: SlugRedirectRule): Partial<SlugRedirect> {
    const columns: Partial<SlugRedirect> = {
      segment: rule.segment,
      organization: { id: rule.organizationId } as Organization,
      scopeCalendar: null,
      targetCalendar: null,
      targetCalendarForm: null,
      targetForm: null,
    };
    if ('formId' in rule) {
      columns.targetForm = { id: rule.formId } as Form;
    } else if ('calendarFormId' in rule) {
      columns.scopeCalendar = { id: rule.calendarId } as Calendar;
      columns.targetCalendarForm = { id: rule.calendarFormId } as CalendarForm;
    } else if ('calendarId' in rule) {
      columns.targetCalendar = { id: rule.calendarId } as Calendar;
    }
    return columns;
  }

  async claimSlug(namespace: SlugNamespace, slug: string, manager?: EntityManager): Promise<void> {
    const result = await this.redirects(manager).delete(this.namespaceWhere(namespace, slug));
    if (result?.affected) {
      this.logger.debug(`Slug "${slug}" claimed by a live ${namespace.segment}, redirect removed`);
    }
  }

  async recordSlugChange(
    rule: SlugRedirectRule,
    oldSlug: string,
    newSlug: string,
    manager?: EntityManager,
  ): Promise<void> {
    if (!oldSlug || oldSlug === newSlug) return;

    const repository = this.redirects(manager);
    await this.claimSlug(rule, newSlug, manager);

    const existing = await repository.findOne({ where: this.namespaceWhere(rule, oldSlug) });

    await repository.save(
      Object.assign(existing ?? repository.create({ sourceSlug: oldSlug }), {
        ...this.ruleColumns(rule),
        origin: SlugRedirectOrigin.AUTO,
        isActive: true,
      }),
    );

    this.logger.debug(`Slug redirect recorded: ${rule.segment} "${oldSlug}" -> "${newSlug}"`);
  }

  async resolveCalendarFormId(
    orgSlug: string,
    calendarSlug: string,
    calendarFormSlug: string,
  ): Promise<string | null> {
    const organizationId = await this.resolveOrganizationId(orgSlug);
    if (!organizationId) return null;

    const calendarId = await this.resolveCalendarId(organizationId, calendarSlug);
    if (!calendarId) return null;

    return this.resolveBookingFormId(organizationId, calendarId, calendarFormSlug);
  }

  private async resolveOrganizationId(slug: string): Promise<string | null> {
    const live = await this.organizationRepository.findOne({
      where: { slug },
      select: { id: true },
    });
    if (live) return live.id;

    const rule = await this.redirectRepository
      .createQueryBuilder('redirect')
      .innerJoin('redirect.organization', 'organization')
      .select(['redirect.id', 'organization.id'])
      .where('redirect.segment = :segment', { segment: SlugRedirectSegment.ORGANIZATION })
      .andWhere('redirect.sourceSlug = :slug', { slug })
      .andWhere('redirect.isActive = true')
      .andWhere('organization.deletedAt IS NULL')
      .getOne();

    if (!rule) return null;
    this.trackHit(rule.id);
    return rule.organization.id;
  }

  private async resolveCalendarId(organizationId: string, slug: string): Promise<string | null> {
    const live = await this.calendarRepository.findOne({
      where: { slug, organization: { id: organizationId } },
      select: { id: true },
    });
    if (live) return live.id;

    const rule = await this.redirectRepository.findOne({
      where: {
        ...this.namespaceWhere({ segment: SlugRedirectSegment.CALENDAR, organizationId }, slug),
        isActive: true,
      },
      relations: { targetCalendar: true },
    });

    if (!rule?.targetCalendar) return null;
    this.trackHit(rule.id);
    return rule.targetCalendar.id;
  }

  private async resolveBookingFormId(
    organizationId: string,
    calendarId: string,
    slug: string,
  ): Promise<string | null> {
    const live = await this.calendarFormRepository.findOne({
      where: { slug, calendar: { id: calendarId } },
      select: { id: true },
    });
    if (live) return live.id;

    const namespaces: SlugNamespace[] = [
      { segment: SlugRedirectSegment.BOOKING_FORM, organizationId, calendarId },
      { segment: SlugRedirectSegment.BOOKING_FORM, organizationId },
    ];

    for (const namespace of namespaces) {
      const rule = await this.redirectRepository.findOne({
        where: { ...this.namespaceWhere(namespace, slug), isActive: true },
        relations: { targetCalendarForm: true, targetForm: true },
      });
      if (!rule) continue;

      const calendarFormId = rule.targetCalendarForm
        ? rule.targetCalendarForm.id
        : await this.findCalendarFormIdForForm(calendarId, rule.targetForm?.id);
      if (!calendarFormId) continue;

      this.trackHit(rule.id);
      return calendarFormId;
    }

    return null;
  }

  private async findCalendarFormIdForForm(
    calendarId: string,
    formId: string | undefined,
  ): Promise<string | null> {
    if (!formId) return null;
    const calendarForm = await this.calendarFormRepository
      .createQueryBuilder('calendarForm')
      .innerJoin('calendarForm.form', 'form')
      .select('calendarForm.id')
      .where('calendarForm.calendarId = :calendarId', { calendarId })
      .andWhere('form.id = :formId', { formId })
      .orderBy('CASE WHEN calendarForm.slug = form.slug THEN 0 ELSE 1 END', 'ASC')
      .addOrderBy('calendarForm.createdAt', 'ASC')
      .getOne();
    return calendarForm?.id ?? null;
  }

  private trackHit(redirectId: string): void {
    this.redirectRepository
      .createQueryBuilder()
      .update(SlugRedirect)
      .set({ hitCount: () => '"hitCount" + 1', lastHitAt: () => 'now()' })
      .where('id = :id', { id: redirectId })
      .execute()
      .catch((error: unknown) => {
        this.logger.warn(`Failed to track redirect hit ${redirectId}: ${String(error)}`);
      });
  }

  async findAll(query: SlugRedirectQueryDto): Promise<PaginatedSlugRedirectResponseDto> {
    const { page = 1, limit = 20, search, segment, origin, organizationId, calendarId } = query;

    const qb = this.redirectRepository
      .createQueryBuilder('redirect')
      .innerJoinAndSelect('redirect.organization', 'organization')
      .leftJoinAndSelect('redirect.scopeCalendar', 'scopeCalendar')
      .leftJoinAndSelect('redirect.targetCalendar', 'targetCalendar')
      .leftJoinAndSelect('redirect.targetCalendarForm', 'targetCalendarForm')
      .leftJoinAndSelect('targetCalendarForm.form', 'targetCalendarFormForm')
      .leftJoinAndSelect('redirect.targetForm', 'targetForm')
      .addSelect(
        `CASE
          WHEN redirect.segment = 'organization' THEN EXISTS (
            SELECT 1 FROM organizations o
            WHERE o.slug = redirect."sourceSlug" AND o."deletedAt" IS NULL)
          WHEN redirect.segment = 'calendar' THEN EXISTS (
            SELECT 1 FROM calendars c
            WHERE c."organizationId" = redirect."organizationId" AND c.slug = redirect."sourceSlug")
          WHEN redirect."scopeCalendarId" IS NOT NULL THEN EXISTS (
            SELECT 1 FROM calendar_forms cf
            WHERE cf."calendarId" = redirect."scopeCalendarId" AND cf.slug = redirect."sourceSlug")
          ELSE EXISTS (
            SELECT 1 FROM calendar_forms cf
            INNER JOIN calendar_forms attached ON attached."calendarId" = cf."calendarId"
            WHERE attached."formId" = redirect."targetFormId" AND cf.slug = redirect."sourceSlug")
        END`,
        'redirect_is_shadowed',
      )
      .where('organization.deletedAt IS NULL');

    if (organizationId) {
      qb.andWhere('redirect.organizationId = :organizationId', { organizationId });
    }
    if (calendarId) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('redirect.scopeCalendarId = :calendarId')
            .orWhere('redirect.targetCalendarId = :calendarId')
            .orWhere(
              `redirect."targetFormId" IN (SELECT cf."formId" FROM calendar_forms cf WHERE cf."calendarId" = :calendarId)`,
            );
        }),
        { calendarId },
      );
    }
    if (segment) {
      qb.andWhere('redirect.segment = :segment', { segment });
    }
    if (origin) {
      qb.andWhere('redirect.origin = :origin', { origin });
    }
    if (search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('redirect.sourceSlug ILIKE :search')
            .orWhere('organization.slug ILIKE :search')
            .orWhere('scopeCalendar.name ILIKE :search')
            .orWhere('targetCalendar.name ILIKE :search')
            .orWhere('targetCalendarForm.slug ILIKE :search')
            .orWhere('targetCalendarFormForm.name ILIKE :search')
            .orWhere('targetForm.name ILIKE :search');
        }),
        { search: `%${search}%` },
      );
    }

    qb.orderBy('redirect.createdAt', 'DESC');

    const total = await qb.getCount();
    const { entities, raw } = await qb
      .clone()
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawAndEntities<{ redirect_id: string; redirect_is_shadowed: boolean }>();

    const shadowedById = new Map(raw.map((row) => [row.redirect_id, row.redirect_is_shadowed]));

    return {
      items: entities.map((redirect) =>
        this.toResponse(redirect, shadowedById.get(redirect.id) ?? false),
      ),
      meta: {
        itemCount: entities.length,
        totalItems: total,
        itemsPerPage: limit,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
      },
    };
  }

  async create(userId: string, dto: CreateSlugRedirectDto): Promise<SlugRedirectResponseDto> {
    const rule = await this.resolveManualRule(dto);
    await this.assertSlugAvailable(rule, dto.sourceSlug);

    let saved: SlugRedirect;
    try {
      saved = await this.redirectRepository.save(
        this.redirectRepository.create({
          ...this.ruleColumns(rule),
          sourceSlug: dto.sourceSlug,
          origin: SlugRedirectOrigin.MANUAL,
          createdBy: { id: userId },
        }),
      );
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string } | undefined)?.code === UNIQUE_VIOLATION
      ) {
        throw new ConflictException('A redirect with this slug already exists');
      }
      throw error;
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.SLUG_REDIRECT.CREATED,
      resourceType: 'slug_redirect',
      resourceId: saved.id,
      resourceName: dto.sourceSlug,
      status: AuditStatus.SUCCESS,
      metadata: { ...rule },
    });

    return this.findOneResponse(saved.id);
  }

  private async resolveManualRule(dto: CreateSlugRedirectDto): Promise<SlugRedirectRule> {
    const { organizationId, segment } = dto;

    const organizationExists = await this.organizationRepository.exists({
      where: { id: organizationId },
    });
    if (!organizationExists) {
      throw new NotFoundException('Organization not found');
    }

    switch (segment) {
      case SlugRedirectSegment.ORGANIZATION:
        if (dto.targetCalendarId || dto.targetCalendarFormId || dto.targetFormId) {
          throw new BadRequestException('An organization alias cannot have another target');
        }
        return { segment, organizationId };

      case SlugRedirectSegment.CALENDAR: {
        if (!dto.targetCalendarId || dto.targetCalendarFormId || dto.targetFormId) {
          throw new BadRequestException('A calendar alias needs a target calendar only');
        }
        const calendarExists = await this.calendarRepository.exists({
          where: { id: dto.targetCalendarId, organization: { id: organizationId } },
        });
        if (!calendarExists) {
          throw new NotFoundException('Calendar not found');
        }
        return { segment, organizationId, calendarId: dto.targetCalendarId };
      }

      case SlugRedirectSegment.BOOKING_FORM: {
        if (dto.targetCalendarId || !!dto.targetCalendarFormId === !!dto.targetFormId) {
          throw new BadRequestException(
            'A booking form alias needs either a booking form or a form as target',
          );
        }
        if (dto.targetFormId) {
          const formExists = await this.formRepository.exists({
            where: { id: dto.targetFormId, organization: { id: organizationId } },
          });
          if (!formExists) {
            throw new NotFoundException('Form not found');
          }
          return { segment, organizationId, formId: dto.targetFormId };
        }
        const calendarForm = await this.calendarFormRepository.findOne({
          where: {
            id: dto.targetCalendarFormId,
            calendar: { organization: { id: organizationId } },
          },
          relations: { calendar: true },
        });
        if (!calendarForm) {
          throw new NotFoundException('Booking form not found');
        }
        return {
          segment,
          organizationId,
          calendarId: calendarForm.calendar.id,
          calendarFormId: calendarForm.id,
        };
      }
    }
  }

  private async assertSlugAvailable(rule: SlugRedirectRule, slug: string): Promise<void> {
    if (await this.isUsedByLivePage(rule, slug)) {
      throw new ConflictException('This slug is already in use');
    }

    const duplicate = await this.redirectRepository.exists({
      where: this.namespaceWhere(rule, slug),
    });
    if (duplicate) {
      throw new ConflictException('A redirect with this slug already exists');
    }
  }

  private async isUsedByLivePage(rule: SlugRedirectRule, slug: string): Promise<boolean> {
    if (rule.segment === SlugRedirectSegment.ORGANIZATION) {
      return this.organizationRepository.exists({ where: { slug } });
    }
    if (rule.segment === SlugRedirectSegment.CALENDAR) {
      return this.calendarRepository.exists({
        where: { organization: { id: rule.organizationId }, slug },
      });
    }
    if ('calendarFormId' in rule) {
      return this.calendarFormRepository.exists({
        where: { calendar: { id: rule.calendarId }, slug },
      });
    }
    const usedByForm = await this.formRepository.exists({
      where: { organization: { id: rule.organizationId }, slug },
    });
    if (usedByForm) return true;
    return this.calendarFormRepository
      .createQueryBuilder('cf')
      .innerJoin('calendar_forms', 'attached', 'attached."calendarId" = cf."calendarId"')
      .where('attached."formId" = :formId', { formId: rule.formId })
      .andWhere('cf.slug = :slug', { slug })
      .getExists();
  }

  async update(
    redirectId: string,
    userId: string,
    dto: UpdateSlugRedirectDto,
  ): Promise<SlugRedirectResponseDto> {
    const redirect = await this.findOneOrFail(redirectId);

    if (redirect.isActive !== dto.isActive) {
      await this.redirectRepository.update(redirect.id, { isActive: dto.isActive });

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.SLUG_REDIRECT.UPDATED,
        resourceType: 'slug_redirect',
        resourceId: redirect.id,
        resourceName: redirect.sourceSlug,
        status: AuditStatus.SUCCESS,
        changes: { isActive: { old: redirect.isActive, new: dto.isActive } },
      });
    }

    return this.findOneResponse(redirect.id);
  }

  async remove(redirectId: string, userId: string): Promise<void> {
    const redirect = await this.findOneOrFail(redirectId);
    await this.redirectRepository.delete(redirect.id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.SLUG_REDIRECT.DELETED,
      resourceType: 'slug_redirect',
      resourceId: redirect.id,
      resourceName: redirect.sourceSlug,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId: redirect.organization.id,
        segment: redirect.segment,
        origin: redirect.origin,
      },
    });
  }

  private async findOneOrFail(redirectId: string): Promise<SlugRedirect> {
    const redirect = await this.redirectRepository.findOne({
      where: { id: redirectId },
      relations: { organization: true },
    });
    if (!redirect) {
      throw new NotFoundException('Redirect not found');
    }
    return redirect;
  }

  private async findOneResponse(redirectId: string): Promise<SlugRedirectResponseDto> {
    const redirect = await this.redirectRepository.findOne({
      where: { id: redirectId, organization: { deletedAt: IsNull() } },
      relations: {
        organization: true,
        scopeCalendar: true,
        targetCalendar: true,
        targetCalendarForm: { form: true },
        targetForm: true,
      },
    });
    if (!redirect) {
      throw new NotFoundException('Redirect not found');
    }
    return this.toResponse(redirect, false);
  }

  toResponse(redirect: SlugRedirect, isShadowed: boolean): SlugRedirectResponseDto {
    const organization = redirect.organization;
    const scope = redirect.scopeCalendar;

    let sourcePath: string;
    let targetPath: string;
    let target: SlugRedirectTargetDto;

    if (redirect.segment === SlugRedirectSegment.ORGANIZATION) {
      sourcePath = `/${redirect.sourceSlug}`;
      targetPath = `/${organization.slug}`;
      target = {
        type: SlugRedirectTargetType.ORGANIZATION,
        id: organization.id,
        name: organization.name,
      };
    } else if (redirect.targetCalendar) {
      sourcePath = `/${organization.slug}/${redirect.sourceSlug}`;
      targetPath = `/${organization.slug}/${redirect.targetCalendar.slug}`;
      target = {
        type: SlugRedirectTargetType.CALENDAR,
        id: redirect.targetCalendar.id,
        name: redirect.targetCalendar.name,
      };
    } else if (redirect.targetCalendarForm && scope) {
      sourcePath = `/${organization.slug}/${scope.slug}/${redirect.sourceSlug}`;
      targetPath = `/${organization.slug}/${scope.slug}/${redirect.targetCalendarForm.slug}`;
      target = {
        type: SlugRedirectTargetType.CALENDAR_FORM,
        id: redirect.targetCalendarForm.id,
        name: redirect.targetCalendarForm.form?.name ?? redirect.targetCalendarForm.slug,
      };
    } else {
      sourcePath = `/${organization.slug}/*/${redirect.sourceSlug}`;
      targetPath = `/${organization.slug}/*/${redirect.targetForm?.slug ?? ''}`;
      target = {
        type: SlugRedirectTargetType.FORM,
        id: redirect.targetForm?.id ?? '',
        name: redirect.targetForm?.name ?? '',
      };
    }

    return {
      id: redirect.id,
      segment: redirect.segment,
      origin: redirect.origin,
      organizationId: organization.id,
      sourceSlug: redirect.sourceSlug,
      sourcePath,
      targetPath,
      scope: scope
        ? { calendarId: scope.id, calendarName: scope.name, calendarSlug: scope.slug }
        : null,
      target,
      isActive: redirect.isActive,
      isShadowed,
      hitCount: redirect.hitCount,
      lastHitAt: redirect.lastHitAt,
      createdAt: redirect.createdAt,
    };
  }
}
