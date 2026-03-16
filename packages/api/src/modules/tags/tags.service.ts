import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, QueryRunner, Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { TagScope } from './enums/tag-scope.enum';
import { TagQueryDto } from './dto/tag-query.dto';
import { TagResponseDto } from './dto/tag-response.dto';
import { UpdateTagsDto } from './dto/update-tags.dto';
import { CalendarTag } from './entities/calendar-tag.entity';
import { FormTag } from './entities/form-tag.entity';
import { Tag } from './entities/tag.entity';

@Injectable()
export class TagsService {
  private readonly logger = new Logger(TagsService.name);

  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
    @InjectRepository(CalendarTag)
    private readonly calendarTagRepository: Repository<CalendarTag>,
    @InjectRepository(FormTag)
    private readonly formTagRepository: Repository<FormTag>,
    private readonly auditService: AuditService,
  ) {}

  toTagResponse(
    tag: Tag,
    organizationId: string,
    calendarCount?: number,
    formCount?: number,
  ): TagResponseDto {
    return {
      id: tag.id,
      name: tag.name,
      description: tag.description,
      color: tag.color,
      scope: tag.scope,
      isGroup: tag.isGroup,
      organizationId: tag.organization?.id ?? organizationId,
      calendarCount,
      formCount,
      createdAt: tag.createdAt,
      updatedAt: tag.updatedAt,
    };
  }

  async findAll(organizationId: string, query: TagQueryDto): Promise<TagResponseDto[]> {
    const { scope, isGroup, search } = query;

    const qb = this.tagRepository
      .createQueryBuilder('tag')
      .where('tag.organizationId = :organizationId', { organizationId });

    if (scope === null) {
      qb.andWhere('tag.scope IS NULL');
    } else if (scope !== undefined) {
      qb.andWhere('tag.scope = :scope', { scope });
    }

    if (isGroup !== undefined) {
      qb.andWhere('tag.isGroup = :isGroup', { isGroup });
    }

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      qb.andWhere('LOWER(tag.name) LIKE :search', { search: searchTerm });
    }

    qb.orderBy('tag.position', 'ASC');

    const tags = await qb.getMany();
    const tagIds = tags.map((t) => t.id);

    const calendarCounts = tagIds.length
      ? await this.calendarTagRepository
          .createQueryBuilder('ct')
          .select('ct.tagId', 'tagId')
          .addSelect('COUNT(ct.id)', 'count')
          .where('ct.tagId IN (:...tagIds)', { tagIds })
          .groupBy('ct.tagId')
          .getRawMany<{ tagId: string; count: string }>()
      : [];

    const formCounts = tagIds.length
      ? await this.formTagRepository
          .createQueryBuilder('ft')
          .select('ft.tagId', 'tagId')
          .addSelect('COUNT(ft.id)', 'count')
          .where('ft.tagId IN (:...tagIds)', { tagIds })
          .groupBy('ft.tagId')
          .getRawMany<{ tagId: string; count: string }>()
      : [];

    const calendarCountMap = new Map(calendarCounts.map((c) => [c.tagId, Number(c.count)]));
    const formCountMap = new Map(formCounts.map((f) => [f.tagId, Number(f.count)]));

    return tags.map((tag) =>
      this.toTagResponse(
        tag,
        organizationId,
        calendarCountMap.get(tag.id) ?? 0,
        formCountMap.get(tag.id) ?? 0,
      ),
    );
  }

  async update(
    organizationId: string,
    userId: string,
    dto: UpdateTagsDto,
  ): Promise<TagResponseDto[]> {
    const queryRunner = this.tagRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const existingTags = await queryRunner.manager.find(Tag, {
        where: { organization: { id: organizationId } },
      });
      const existingMap = new Map(existingTags.map((t) => [t.id, t]));

      const incomingIds = new Set<string>();
      const resultTags: Tag[] = [];

      for (let i = 0; i < dto.tags.length; i++) {
        const item = dto.tags[i];

        if (item.id) {
          const existing = existingMap.get(item.id);
          if (!existing) {
            throw new BadRequestException(`Tag ${item.id} does not belong to this organization`);
          }

          if (item.scope !== undefined) {
            await this.validateScopeChange(existing, item.scope, queryRunner);
          }

          if (incomingIds.has(item.id)) {
            throw new BadRequestException('Duplicate tag IDs are not allowed');
          }
          incomingIds.add(item.id);

          const updatePayload: Record<string, unknown> = { position: i };
          if (item.name !== undefined) updatePayload.name = item.name;
          if (item.description !== undefined) updatePayload.description = item.description;
          if (item.color !== undefined) updatePayload.color = item.color;
          if (item.scope !== undefined) updatePayload.scope = item.scope;
          if (item.isGroup !== undefined) updatePayload.isGroup = item.isGroup;

          await queryRunner.manager.update(Tag, item.id, updatePayload);
          resultTags.push(Object.assign({}, existing, updatePayload) as Tag);
        } else {
          const newTag = queryRunner.manager.create(Tag, {
            name: item.name,
            description: item.description ?? null,
            color: item.color ?? null,
            scope: item.scope ?? null,
            isGroup: item.isGroup ?? false,
            position: i,
            organization: { id: organizationId },
          });
          const saved = await queryRunner.manager.save(newTag);
          resultTags.push(saved);
        }
      }

      const toDelete = existingTags.filter((t) => !incomingIds.has(t.id));
      if (toDelete.length > 0) {
        await queryRunner.manager.remove(toDelete);
      }

      await queryRunner.commitTransaction();

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.TAG.UPDATED,
        resourceType: 'organization',
        resourceId: organizationId,
        status: AuditStatus.SUCCESS,
        metadata: {
          created: dto.tags.filter((t) => !t.id).length,
          updated: dto.tags.filter((t) => !!t.id).length,
          deleted: toDelete.length,
        },
      });

      return resultTags.map((tag) => this.toTagResponse(tag, organizationId));
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async syncCalendarTags(
    calendarId: string,
    organizationId: string,
    tagIds: string[],
  ): Promise<void> {
    if (tagIds.length > 0) {
      const tags = await this.tagRepository.find({
        where: { id: In(tagIds), organization: { id: organizationId } },
      });

      if (tags.length !== tagIds.length) {
        throw new BadRequestException('One or more tags do not belong to this organization');
      }

      const invalidTags = tags.filter((t) => t.scope === TagScope.FORM);
      if (invalidTags.length > 0) {
        throw new BadRequestException(
          `Tags [${invalidTags.map((t) => t.name).join(', ')}] can only be assigned to forms`,
        );
      }
    }

    const queryRunner = this.tagRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.delete(CalendarTag, { calendar: { id: calendarId } });
      if (tagIds.length > 0) {
        const newAssignments = tagIds.map((tagId) =>
          queryRunner.manager.create(CalendarTag, {
            calendar: { id: calendarId },
            tag: { id: tagId },
          }),
        );
        await queryRunner.manager.save(newAssignments);
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async syncFormTags(formId: string, organizationId: string, tagIds: string[]): Promise<void> {
    if (tagIds.length > 0) {
      const tags = await this.tagRepository.find({
        where: { id: In(tagIds), organization: { id: organizationId } },
      });

      if (tags.length !== tagIds.length) {
        throw new BadRequestException('One or more tags do not belong to this organization');
      }

      const invalidTags = tags.filter((t) => t.scope === TagScope.CALENDAR);
      if (invalidTags.length > 0) {
        throw new BadRequestException(
          `Tags [${invalidTags.map((t) => t.name).join(', ')}] can only be assigned to calendars`,
        );
      }
    }

    const queryRunner = this.tagRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.delete(FormTag, { form: { id: formId } });
      if (tagIds.length > 0) {
        const newAssignments = tagIds.map((tagId) =>
          queryRunner.manager.create(FormTag, {
            form: { id: formId },
            tag: { id: tagId },
          }),
        );
        await queryRunner.manager.save(newAssignments);
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async loadCalendarTags(calendarIds: string[]): Promise<Map<string, TagResponseDto[]>> {
    if (!calendarIds.length) return new Map();

    const calendarTags = await this.calendarTagRepository
      .createQueryBuilder('ct')
      .leftJoinAndSelect('ct.tag', 'tag')
      .leftJoinAndSelect('ct.calendar', 'calendar')
      .where('ct.calendarId IN (:...calendarIds)', { calendarIds })
      .orderBy('tag.position', 'ASC')
      .getMany();

    const tagsByCalendar = new Map<string, TagResponseDto[]>();
    for (const ct of calendarTags) {
      const calId = ct.calendar?.id;
      if (!calId) continue;
      const list = tagsByCalendar.get(calId) || [];
      list.push(this.toTagResponse(ct.tag, ''));
      tagsByCalendar.set(calId, list);
    }

    return tagsByCalendar;
  }

  async loadFormTags(formIds: string[]): Promise<Map<string, TagResponseDto[]>> {
    if (!formIds.length) return new Map();

    const formTags = await this.formTagRepository
      .createQueryBuilder('ft')
      .leftJoinAndSelect('ft.tag', 'tag')
      .leftJoinAndSelect('ft.form', 'form')
      .where('ft.formId IN (:...formIds)', { formIds })
      .orderBy('tag.position', 'ASC')
      .getMany();

    const tagsByForm = new Map<string, TagResponseDto[]>();
    for (const ft of formTags) {
      const fId = ft.form?.id;
      if (!fId) continue;
      const list = tagsByForm.get(fId) || [];
      list.push(this.toTagResponse(ft.tag, ''));
      tagsByForm.set(fId, list);
    }

    return tagsByForm;
  }

  private async validateScopeChange(
    existing: Tag,
    newScope: TagScope | null,
    queryRunner: QueryRunner,
  ): Promise<void> {
    if (newScope === existing.scope) return;

    if (newScope === TagScope.CALENDAR) {
      const formCount = await queryRunner.manager.count(FormTag, {
        where: { tag: { id: existing.id } },
      });
      if (formCount > 0) {
        throw new BadRequestException(
          `Cannot restrict tag "${existing.name}" to calendars only — it has ${formCount} form assignment(s)`,
        );
      }
    }

    if (newScope === TagScope.FORM) {
      const calendarCount = await queryRunner.manager.count(CalendarTag, {
        where: { tag: { id: existing.id } },
      });
      if (calendarCount > 0) {
        throw new BadRequestException(
          `Cannot restrict tag "${existing.name}" to forms only — it has ${calendarCount} calendar assignment(s)`,
        );
      }
    }
  }
}
