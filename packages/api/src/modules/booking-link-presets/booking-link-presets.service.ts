import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { BookingLinkPresetQueryDto } from './dto/booking-link-preset-query.dto';
import { BookingLinkPresetResponseDto } from './dto/booking-link-preset-response.dto';
import { CreateBookingLinkPresetDto } from './dto/create-booking-link-preset.dto';
import { PaginatedBookingLinkPresetResponseDto } from './dto/paginated-booking-link-preset-response.dto';
import { ResolvedBookingLinkPresetDto } from './dto/resolved-booking-link-preset.dto';
import { UpdateBookingLinkPresetDto } from './dto/update-booking-link-preset.dto';
import { BookingLinkPreset } from './entities/booking-link-preset.entity';

@Injectable()
export class BookingLinkPresetsService {
  private readonly logger = new Logger(BookingLinkPresetsService.name);

  constructor(
    @InjectRepository(BookingLinkPreset)
    private readonly repository: Repository<BookingLinkPreset>,
    private readonly auditService: AuditService,
  ) {}

  toResponse(preset: BookingLinkPreset): BookingLinkPresetResponseDto {
    return {
      id: preset.id,
      calendarForm: {
        id: preset.calendarForm?.id ?? '',
        slug: preset.calendarForm?.slug ?? '',
      },
      token: preset.token,
      label: preset.label,
      description: preset.description,
      payload: preset.payload,
      expiresAt: preset.expiresAt,
      maxUses: preset.maxUses,
      useCount: preset.useCount,
      isRevoked: preset.isRevoked,
      revokedAt: preset.revokedAt,
      lastUsedAt: preset.lastUsedAt,
      createdBy: preset.createdBy
        ? { id: preset.createdBy.id, email: preset.createdBy.email }
        : null,
      metadata: preset.metadata,
      createdAt: preset.createdAt,
      updatedAt: preset.updatedAt,
    };
  }

  private generateToken(): string {
    return randomBytes(12).toString('base64url');
  }

  private async generateUniqueToken(): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const token = this.generateToken();
      const exists = await this.repository.findOne({
        where: { token },
        withDeleted: true,
      });
      if (!exists) return token;
    }
    throw new InternalServerErrorException('Failed to generate unique token');
  }

  async create(
    calendarForm: CalendarForm,
    dto: CreateBookingLinkPresetDto,
    userId: string,
  ): Promise<BookingLinkPresetResponseDto> {
    const token = await this.generateUniqueToken();

    const preset = this.repository.create({
      calendarForm: { id: calendarForm.id },
      token,
      label: dto.label,
      description: dto.description ?? null,
      payload: dto.payload,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      maxUses: dto.maxUses ?? null,
      metadata: dto.metadata ?? null,
      createdBy: { id: userId },
    });

    const saved = await this.repository.save(preset);

    this.logger.debug(`Booking link preset created: ${saved.id}`);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BOOKING_LINK_PRESET.CREATED,
      resourceType: 'booking_link_preset',
      resourceId: saved.id,
      resourceName: dto.label,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarFormId: calendarForm.id,
        token,
      },
    });

    const result = await this.findOne(saved.id);
    return this.toResponse(result);
  }

  async findAll(
    calendarFormId: string,
    query: BookingLinkPresetQueryDto,
  ): Promise<PaginatedBookingLinkPresetResponseDto> {
    const { page = 1, limit = 20, search, isRevoked, isExpired } = query;

    const qb = this.repository
      .createQueryBuilder('preset')
      .leftJoinAndSelect('preset.createdBy', 'createdBy')
      .leftJoinAndSelect('preset.calendarForm', 'calendarForm')
      .where('preset.calendarFormId = :calendarFormId', { calendarFormId });

    if (search) {
      qb.andWhere('preset.label ILIKE :search', { search: `%${search}%` });
    }

    if (isRevoked !== undefined) {
      qb.andWhere('preset.isRevoked = :isRevoked', { isRevoked });
    }

    if (isExpired === true) {
      qb.andWhere(
        '(preset.expiresAt IS NOT NULL AND preset.expiresAt < NOW()) OR (preset.maxUses IS NOT NULL AND preset.useCount >= preset.maxUses)',
      );
    }

    if (isExpired === false) {
      qb.andWhere('(preset.expiresAt IS NULL OR preset.expiresAt >= NOW())');
      qb.andWhere('(preset.maxUses IS NULL OR preset.useCount < preset.maxUses)');
    }

    qb.orderBy('preset.createdAt', 'DESC');

    const result = await paginate<BookingLinkPreset>(qb, { page, limit });

    return {
      items: result.items.map((preset) => this.toResponse(preset)),
      meta: {
        itemCount: result.meta.itemCount,
        totalItems: result.meta.totalItems,
        itemsPerPage: result.meta.itemsPerPage,
        totalPages: result.meta.totalPages,
        currentPage: result.meta.currentPage,
      },
    };
  }

  async findOne(id: string, calendarFormId?: string): Promise<BookingLinkPreset> {
    const preset = await this.repository.findOne({
      where: { id },
      relations: ['calendarForm', 'createdBy'],
    });

    if (!preset) {
      throw new NotFoundException('Booking link preset not found');
    }

    if (calendarFormId && preset.calendarForm.id !== calendarFormId) {
      throw new NotFoundException('Booking link preset not found');
    }

    return preset;
  }

  async update(
    id: string,
    calendarFormId: string,
    dto: UpdateBookingLinkPresetDto,
    userId: string,
  ): Promise<BookingLinkPresetResponseDto> {
    const preset = await this.findOne(id, calendarFormId);
    const changes: Record<string, { old: unknown; new: unknown }> = {};

    if (dto.label !== undefined && dto.label !== preset.label) {
      changes.label = { old: preset.label, new: dto.label };
      preset.label = dto.label;
    }

    if (dto.description !== undefined && dto.description !== preset.description) {
      changes.description = { old: preset.description, new: dto.description };
      preset.description = dto.description ?? null;
    }

    if (dto.expiresAt !== undefined) {
      const newExpiresAt = dto.expiresAt ? new Date(dto.expiresAt) : null;
      changes.expiresAt = { old: preset.expiresAt, new: newExpiresAt };
      preset.expiresAt = newExpiresAt;
    }

    if (dto.maxUses !== undefined) {
      changes.maxUses = { old: preset.maxUses, new: dto.maxUses };
      preset.maxUses = dto.maxUses ?? null;
    }

    if (dto.metadata !== undefined) {
      changes.metadata = { old: preset.metadata, new: dto.metadata };
      preset.metadata = dto.metadata ?? null;
    }

    if (Object.keys(changes).length > 0) {
      await this.repository.save(preset);

      this.auditService.log({
        actorId: userId,
        actorType: ActorType.USER,
        eventType: EventTypes.BOOKING_LINK_PRESET.UPDATED,
        resourceType: 'booking_link_preset',
        resourceId: id,
        resourceName: preset.label,
        status: AuditStatus.SUCCESS,
        changes,
      });
    }

    const updated = await this.findOne(id);
    return this.toResponse(updated);
  }

  async revoke(
    id: string,
    calendarFormId: string,
    userId: string,
  ): Promise<BookingLinkPresetResponseDto> {
    const preset = await this.findOne(id, calendarFormId);

    if (preset.isRevoked) {
      throw new BadRequestException('Booking link preset is already revoked');
    }

    preset.isRevoked = true;
    preset.revokedAt = new Date();
    await this.repository.save(preset);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BOOKING_LINK_PRESET.REVOKED,
      resourceType: 'booking_link_preset',
      resourceId: id,
      resourceName: preset.label,
      status: AuditStatus.SUCCESS,
    });

    const updated = await this.findOne(id);
    return this.toResponse(updated);
  }

  async remove(id: string, calendarFormId: string, userId: string): Promise<void> {
    const preset = await this.findOne(id, calendarFormId);

    await this.repository.softDelete(id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.BOOKING_LINK_PRESET.DELETED,
      resourceType: 'booking_link_preset',
      resourceId: id,
      resourceName: preset.label,
      status: AuditStatus.SUCCESS,
    });
  }

  private validatePresetUsability(preset: BookingLinkPreset): void {
    if (preset.isRevoked) {
      throw new BadRequestException('This booking link has been revoked');
    }

    if (preset.expiresAt && preset.expiresAt < new Date()) {
      throw new BadRequestException('This booking link has expired');
    }

    if (preset.maxUses !== null && preset.useCount >= preset.maxUses) {
      throw new BadRequestException('This booking link has reached its usage limit');
    }
  }

  async resolvePresetPayload(token: string): Promise<ResolvedBookingLinkPresetDto> {
    const preset = await this.repository.findOne({
      where: { token },
      relations: ['calendarForm'],
    });

    if (!preset) {
      throw new NotFoundException('Invalid or unknown token');
    }

    this.validatePresetUsability(preset);

    return {
      calendarFormId: preset.calendarForm.id,
      fields: preset.payload.map((override) => {
        const field: { fieldId: string; isLocked: boolean; value?: unknown } = {
          fieldId: override.fieldId,
          isLocked: override.isLocked,
        };

        if ('value' in override) {
          field.value = override.value;
        }

        return field;
      }),
    };
  }

  async consumeUse(token: string): Promise<void> {
    const preset = await this.repository.findOne({
      where: { token },
      relations: ['calendarForm'],
    });

    if (!preset) {
      return;
    }

    const result = await this.repository
      .createQueryBuilder()
      .update(BookingLinkPreset)
      .set({
        useCount: () => '"useCount" + 1',
        lastUsedAt: new Date(),
      })
      .where('id = :id', { id: preset.id })
      .andWhere('("maxUses" IS NULL OR "useCount" < "maxUses")')
      .andWhere('"isRevoked" = false')
      .andWhere('("expiresAt" IS NULL OR "expiresAt" > NOW())')
      .execute();

    if (result.affected && result.affected > 0) {
      this.auditService.log({
        actorType: ActorType.SYSTEM,
        eventType: EventTypes.BOOKING_LINK_PRESET.RESOLVED,
        resourceType: 'booking_link_preset',
        resourceId: preset.id,
        resourceName: preset.label,
        status: AuditStatus.SUCCESS,
        metadata: {
          calendarFormId: preset.calendarForm?.id,
          token,
        },
      });
    }
  }
}
