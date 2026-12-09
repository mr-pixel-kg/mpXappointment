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
import { EntityManager, Repository } from 'typeorm';

import { FormRole } from '../../common/enums/form-role.enum';
import { FormVisibility } from '../../common/enums/form-visibility.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { FAVICON_VALIDATION, StoragePaths } from '../../storage/constants/storage.constants';
import { ImageService } from '../../storage/image.service';
import { StorageService } from '../../storage/storage.service';
import type { StorageConfig } from '../../config/storage.config';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { type CreateMediaInput, MediaService } from '../media/media.service';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationAccess, resolveEffectiveRole } from '../rbac/effective-role';
import { OrganizationQuotaService } from '../organizations/services/organization-quota.service';
import { SlugRedirectSegment } from '../redirects/entities/slug-redirect.entity';
import { SlugRedirectsService } from '../redirects/slug-redirects.service';
import { TagsService } from '../tags/tags.service';
import { TagResponseDto } from '../tags/dto/tag-response.dto';
import { FormTag } from '../tags/entities/form-tag.entity';
import { AdminFormQueryDto, AdminFormSortField } from './dto/admin-form-query.dto';
import { AdminFormResponseDto, PaginatedAdminFormResponseDto } from './dto/admin-form-response.dto';
import { CreateFormDto } from './dto/create-form.dto';
import { FormMemberPreviewDto } from './dto/form-member-preview.dto';
import { FormQueryDto, FormSortField } from './dto/form-query.dto';
import { FormResponseDto } from './dto/form-response.dto';
import { PaginatedFormResponseDto } from './dto/paginated-form-response.dto';
import { UpdateFormDto } from './dto/update-form.dto';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';

@Injectable()
export class FormsService {
  private readonly logger = new Logger(FormsService.name);
  private readonly storageBucket: string;

  constructor(
    @InjectRepository(Form)
    private readonly formRepository: Repository<Form>,
    @InjectRepository(FormMember)
    private readonly formMemberRepository: Repository<FormMember>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly auditService: AuditService,
    @Inject(forwardRef(() => OrganizationQuotaService))
    private readonly organizationQuotaService: OrganizationQuotaService,
    private readonly storageService: StorageService,
    private readonly mediaService: MediaService,
    private readonly imageService: ImageService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => TagsService))
    private readonly tagsService: TagsService,
    private readonly slugRedirectsService: SlugRedirectsService,
  ) {
    const storageConfig = this.configService.getOrThrow<StorageConfig>('storage');
    this.storageBucket = storageConfig.API_STORAGE_BUCKET;
  }

  toFormResponse(
    form: Form,
    role: FormRole | null,
    accessRole: FormRole | null,
    tags?: TagResponseDto[],
  ): FormResponseDto {
    const resolvedTags =
      tags ??
      form.tags?.map((ft) => this.tagsService.toTagResponse(ft.tag, form.organization?.id ?? '')) ??
      [];

    return {
      id: form.id,
      name: form.name,
      slug: form.slug,
      description: form.description,
      color: form.color,
      visibility: form.visibility,
      isActive: form.isActive,
      browserTitle: form.browserTitle ?? null,
      faviconUrl: form.favicon?.url ?? null,
      stepper: form.stepper,
      organizationId: form.organization?.id ?? '',
      role,
      accessRole,
      tags: resolvedTags,
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    };
  }

  private async generateUniqueSlug(organizationId: string, name: string): Promise<string> {
    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = baseSlug || 'form';
    let counter = 1;

    while (
      await this.formRepository.findOne({
        where: { organization: { id: organizationId }, slug },
      })
    ) {
      slug = `${baseSlug || 'form'}-${counter}`;
      counter++;
    }

    return slug;
  }

  async create(
    organizationId: string,
    userId: string,
    dto: CreateFormDto,
  ): Promise<FormResponseDto> {
    const canAdd = await this.organizationQuotaService.canAddForm(organizationId);
    if (!canAdd) {
      throw new ForbiddenException('Form quota exceeded for this organization');
    }

    const slug = dto.slug || (await this.generateUniqueSlug(organizationId, dto.name));

    const queryRunner = this.formRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let savedForm: Form;

    try {
      const form = queryRunner.manager.create(Form, {
        name: dto.name,
        slug,
        description: dto.description || null,
        color: dto.color || null,
        visibility: dto.visibility || FormVisibility.PRIVATE,
        isActive: dto.isActive ?? true,
        browserTitle: dto.browserTitle || null,
        stepper: dto.stepper ?? true,
        organization: { id: organizationId },
      });
      savedForm = await queryRunner.manager.save(form);
      await this.slugRedirectsService.claimSlug(
        { segment: SlugRedirectSegment.BOOKING_FORM, organizationId },
        slug,
        queryRunner.manager,
      );

      const formMember = queryRunner.manager.create(FormMember, {
        form: { id: savedForm.id },
        user: { id: userId },
        role: FormRole.OWNER,
      });
      await queryRunner.manager.save(formMember);

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    if (dto.tagIds?.length) {
      await this.tagsService.syncFormTags(savedForm.id, organizationId, dto.tagIds);
    }

    this.logger.debug(`Form created: ${savedForm.id} in org: ${organizationId}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.CREATED,
      resourceType: 'form',
      resourceId: savedForm.id,
      resourceName: savedForm.name,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        visibility: savedForm.visibility,
      },
    });

    return {
      id: savedForm.id,
      name: savedForm.name,
      slug: savedForm.slug,
      description: savedForm.description,
      color: savedForm.color,
      visibility: savedForm.visibility,
      isActive: savedForm.isActive,
      browserTitle: savedForm.browserTitle ?? null,
      faviconUrl: null,
      stepper: savedForm.stepper,
      organizationId,
      role: FormRole.OWNER,
      accessRole: FormRole.OWNER,
      createdAt: savedForm.createdAt,
      updatedAt: savedForm.updatedAt,
    };
  }

  async findById(formId: string): Promise<Form> {
    const form = await this.formRepository.findOne({
      where: { id: formId },
      relations: ['organization', 'tags', 'tags.tag'],
    });

    if (!form) {
      throw new NotFoundException('Form not found');
    }

    return form;
  }

  async findBySlug(organizationId: string, slug: string): Promise<Form> {
    const form = await this.formRepository.findOne({
      where: { organization: { id: organizationId }, slug },
      relations: ['organization', 'tags', 'tags.tag'],
    });

    if (!form) {
      throw new NotFoundException('Form not found');
    }

    return form;
  }

  async findAllAdmin(query: AdminFormQueryDto): Promise<PaginatedAdminFormResponseDto> {
    const {
      page = 1,
      limit = 20,
      search,
      organizationId,
      visibility,
      isActive,
      createdFrom,
      createdTo,
      sortBy = AdminFormSortField.CREATED_AT,
      sortOrder = SortOrder.DESC,
    } = query;

    const queryBuilder = this.formRepository
      .createQueryBuilder('form')
      .leftJoinAndSelect('form.organization', 'organization')
      .leftJoinAndSelect('form.favicon', 'favicon');

    if (organizationId) {
      queryBuilder.andWhere('form.organizationId = :organizationId', { organizationId });
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere('(LOWER(form.name) LIKE :search OR LOWER(form.slug) LIKE :search)', {
        search: searchTerm,
      });
    }

    if (visibility) {
      queryBuilder.andWhere('form.visibility = :visibility', { visibility });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('form.isActive = :isActive', { isActive });
    }

    if (createdFrom) {
      queryBuilder.andWhere('form.createdAt >= :createdFrom', {
        createdFrom: new Date(createdFrom),
      });
    }

    if (createdTo) {
      queryBuilder.andWhere('form.createdAt <= :createdTo', {
        createdTo: new Date(createdTo),
      });
    }

    const sortOrderValue = sortOrder === SortOrder.ASC ? 'ASC' : 'DESC';
    switch (sortBy) {
      case AdminFormSortField.NAME:
        queryBuilder.orderBy('form.name', sortOrderValue);
        break;
      case AdminFormSortField.CREATED_AT:
      default:
        queryBuilder.orderBy('form.createdAt', sortOrderValue);
        break;
    }

    const result = await paginate<Form>(queryBuilder, { page, limit });

    const formIds = result.items.map((f) => f.id);

    const memberCounts =
      formIds.length > 0
        ? await this.formMemberRepository
            .createQueryBuilder('member')
            .select('member.formId', 'formId')
            .addSelect('COUNT(member.id)', 'count')
            .where('member.formId IN (:...formIds)', { formIds })
            .groupBy('member.formId')
            .getRawMany<{ formId: string; count: string }>()
        : [];

    const memberCountMap = new Map(memberCounts.map((m) => [m.formId, Number(m.count)]));

    const tagsByForm = await this.tagsService.loadFormTags(formIds);

    const items: AdminFormResponseDto[] = result.items.map((form) => ({
      id: form.id,
      name: form.name,
      slug: form.slug,
      description: form.description,
      color: form.color,
      visibility: form.visibility,
      isActive: form.isActive,
      browserTitle: form.browserTitle ?? null,
      faviconUrl: form.favicon?.url ?? null,
      stepper: form.stepper,
      organizationId: form.organization?.id ?? '',
      organizationName: form.organization?.name ?? '',
      organizationSlug: form.organization?.slug ?? '',
      tags: tagsByForm.get(form.id) ?? [],
      memberCount: memberCountMap.get(form.id) ?? 0,
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    }));

    return {
      items,
      meta: result.meta,
    };
  }

  async findByOrganizationPaginated(
    organizationId: string,
    userId: string,
    access: OrganizationAccess,
    query: FormQueryDto,
  ): Promise<PaginatedFormResponseDto> {
    const {
      page = 1,
      limit = 20,
      sort = FormSortField.NAME,
      order = SortOrder.ASC,
      search,
      visibility,
      isActive,
      role,
      tagIds,
    } = query;

    const queryBuilder = this.formRepository
      .createQueryBuilder('form')
      .leftJoinAndSelect('form.favicon', 'favicon')
      .where('form.organizationId = :organizationId', { organizationId });

    if (visibility) {
      queryBuilder.andWhere('form.visibility = :visibility', { visibility });
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere('LOWER(form.name) LIKE :search', { search: searchTerm });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('form.isActive = :isActive', { isActive });
    }

    if (role) {
      queryBuilder.andWhere(
        `form.id IN (
          SELECT fm2."formId" FROM form_members fm2
          WHERE fm2."userId" = :userId AND fm2.role = :role
        )`,
        { userId, role },
      );
    }

    if (tagIds?.length) {
      queryBuilder.innerJoin(
        FormTag,
        'ft',
        'ft."formId" = form.id AND ft."tagId" IN (:...tagIds)',
        { tagIds },
      );
    }

    queryBuilder
      .leftJoin('form_tags', 'gft', 'gft."formId" = form.id')
      .leftJoin('tags', 'gt', 'gt.id = gft."tagId" AND gt."isGroup" = true')
      .addSelect('MIN(gt.position)', 'minGroupPosition')
      .groupBy('form.id')
      .addGroupBy('favicon.id');

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy('MIN(gt.position)', 'ASC', 'NULLS FIRST').addOrderBy(sortField, sortOrder);

    const result = await paginate<Form>(queryBuilder, { page, limit });

    const formIds = result.items.map((f) => f.id);

    const allMembers = formIds.length
      ? await this.formMemberRepository
          .createQueryBuilder('member')
          .leftJoinAndSelect('member.form', 'form')
          .leftJoinAndSelect('member.user', 'user')
          .leftJoinAndSelect('user.avatar', 'avatar')
          .where('member.formId IN (:...formIds)', { formIds })
          .orderBy('member.createdAt', 'ASC')
          .getMany()
      : [];

    const roleMap = new Map<string, FormRole>();
    for (const member of allMembers) {
      if (member.user?.id === userId && member.form?.id) {
        roleMap.set(member.form.id, member.role);
      }
    }

    const membersByForm = new Map<string, FormMemberPreviewDto[]>();
    for (const member of allMembers) {
      const formId = member.form?.id;
      if (!formId) continue;

      const list = membersByForm.get(formId) || [];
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
        membersByForm.set(formId, list);
      }
    }

    const tagsByForm = await this.tagsService.loadFormTags(formIds);

    const items: FormResponseDto[] = result.items.map((form) => ({
      id: form.id,
      name: form.name,
      slug: form.slug,
      description: form.description,
      color: form.color,
      visibility: form.visibility,
      isActive: form.isActive,
      browserTitle: form.browserTitle ?? null,
      faviconUrl: form.favicon?.url ?? null,
      stepper: form.stepper,
      organizationId,
      role: roleMap.get(form.id) ?? null,
      accessRole: resolveEffectiveRole(FormRole, {
        isGlobalAdmin: access.isGlobalAdmin,
        memberRole: roleMap.get(form.id) ?? null,
        orgRole: access.orgRole,
        orgVisible: form.visibility === FormVisibility.ORGANIZATION,
      }),
      tags: tagsByForm.get(form.id) || [],
      members: membersByForm.get(form.id) || [],
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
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
    form: Form,
    formMember: FormMember | null,
    accessRole: FormRole | null,
    userId: string,
    dto: UpdateFormDto,
  ): Promise<FormResponseDto> {
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.name && dto.name !== form.name) {
      changes.name = { old: form.name, new: dto.name };
    }
    if (dto.slug && dto.slug !== form.slug) {
      changes.slug = { old: form.slug, new: dto.slug };
    }
    if (dto.description !== undefined && dto.description !== form.description) {
      changes.description = { old: form.description, new: dto.description };
    }
    if (dto.color !== undefined && dto.color !== form.color) {
      changes.color = { old: form.color, new: dto.color };
    }
    if (dto.visibility && dto.visibility !== form.visibility) {
      if (accessRole !== FormRole.OWNER) {
        throw new ForbiddenException('Only the form owner can change visibility');
      }
      changes.visibility = { old: form.visibility, new: dto.visibility };
    }
    if (dto.browserTitle !== undefined && dto.browserTitle !== form.browserTitle) {
      changes.browserTitle = { old: form.browserTitle, new: dto.browserTitle };
    }
    if (dto.stepper !== undefined && dto.stepper !== form.stepper) {
      changes.stepper = { old: form.stepper, new: dto.stepper };
    }

    const { tagIds, ...formUpdate } = dto;
    await this.formRepository.manager.transaction(async (manager) => {
      await manager.getRepository(Form).update(form.id, formUpdate);
      if (changes.slug && dto.slug) {
        await this.applySlugChange(manager, form, dto.slug);
      }
    });

    if (tagIds !== undefined) {
      await this.tagsService.syncFormTags(form.id, form.organization?.id ?? '', tagIds);
    }

    this.logger.debug(`Form updated: ${form.id}`);

    if (Object.keys(changes).length > 0) {
      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.FORM.UPDATED,
        resourceType: 'form',
        resourceId: form.id,
        resourceName: form.name,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    const updatedForm = await this.findById(form.id);
    return this.toFormResponse(updatedForm, formMember?.role ?? null, accessRole);
  }

  private async applySlugChange(
    manager: EntityManager,
    form: Form,
    newSlug: string,
  ): Promise<void> {
    const organizationId =
      form.organization?.id ??
      (
        await manager.getRepository(Form).findOne({
          where: { id: form.id },
          relations: { organization: true },
        })
      )?.organization.id;
    if (!organizationId) {
      throw new NotFoundException('Form not found');
    }

    const calendarForms = manager.getRepository(CalendarForm);
    const inherited = await calendarForms.find({
      where: { form: { id: form.id }, slug: form.slug },
      relations: { calendar: true },
    });

    for (const calendarForm of inherited) {
      const taken = await calendarForms.exists({
        where: { calendar: { id: calendarForm.calendar.id }, slug: newSlug },
      });
      if (taken) continue;

      await calendarForms.update(calendarForm.id, { slug: newSlug });
      await this.slugRedirectsService.claimSlug(
        {
          segment: SlugRedirectSegment.BOOKING_FORM,
          organizationId,
          calendarId: calendarForm.calendar.id,
        },
        newSlug,
        manager,
      );
    }

    await this.slugRedirectsService.recordSlugChange(
      { segment: SlugRedirectSegment.BOOKING_FORM, organizationId, formId: form.id },
      form.slug,
      newSlug,
      manager,
    );
  }

  async updateSchema(form: Form, userId: string, schema: Record<string, unknown>): Promise<Form> {
    form.schema = schema;
    await this.formRepository.save(form);

    this.logger.debug(`Form schema updated: ${form.id}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.SCHEMA_UPDATED,
      resourceType: 'form',
      resourceId: form.id,
      resourceName: form.name,
      status: AuditStatus.SUCCESS,
    });

    return this.findById(form.id);
  }

  async delete(form: Form, userId: string): Promise<void> {
    await this.formRepository.delete(form.id);

    this.logger.debug(`Form deleted: ${form.id}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.DELETED,
      resourceType: 'form',
      resourceId: form.id,
      resourceName: form.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId: form.organization?.id },
    });
  }

  async uploadFavicon(
    formId: string,
    formMember: FormMember | null,
    accessRole: FormRole | null,
    userId: string,
    file: Express.Multer.File,
  ): Promise<FormResponseDto> {
    const form = await this.findById(formId);
    const oldFavicon = form.favicon;

    const processedImage = await this.imageService.processSquareImage(
      file.buffer,
      FAVICON_VALIDATION,
    );

    const filename = StoragePaths.generateTimestampedFilename(processedImage.extension);
    const objectKey = StoragePaths.formFavicon(formId, filename);

    const uploadResult = await this.storageService.uploadFile(
      this.storageBucket,
      objectKey,
      processedImage.buffer,
      { contentType: processedImage.mimeType, size: processedImage.buffer.length },
    );

    const mediaInput: CreateMediaInput = {
      bucket: this.storageBucket,
      key: objectKey,
      originalName: file.originalname,
      mimeType: processedImage.mimeType,
      size: processedImage.buffer.length,
      etag: uploadResult.etag,
    };
    form.favicon = await this.mediaService.create(mediaInput);
    const updatedForm = await this.formRepository.save(form);

    if (oldFavicon) {
      await this.mediaService.softDelete(oldFavicon.id);
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.UPDATED,
      resourceType: 'form',
      resourceId: form.id,
      resourceName: form.name,
      status: AuditStatus.SUCCESS,
      metadata: { action: 'favicon_uploaded' },
    });

    return this.toFormResponse(updatedForm, formMember?.role ?? null, accessRole);
  }

  async deleteFavicon(
    formId: string,
    formMember: FormMember | null,
    accessRole: FormRole | null,
    userId: string,
  ): Promise<FormResponseDto> {
    const form = await this.findById(formId);

    if (!form.favicon) {
      throw new NotFoundException('Form does not have a favicon');
    }

    const oldFavicon = form.favicon;
    form.favicon = null;
    const updatedForm = await this.formRepository.save(form);
    await this.mediaService.softDelete(oldFavicon.id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.UPDATED,
      resourceType: 'form',
      resourceId: form.id,
      resourceName: form.name,
      status: AuditStatus.SUCCESS,
      metadata: { action: 'favicon_deleted' },
    });

    return this.toFormResponse(updatedForm, formMember?.role ?? null, accessRole);
  }

  private getSortField(sort: FormSortField): string {
    switch (sort) {
      case FormSortField.CREATED_AT:
        return 'form.createdAt';
      case FormSortField.UPDATED_AT:
        return 'form.updatedAt';
      case FormSortField.NAME:
      default:
        return 'form.name';
    }
  }
}
