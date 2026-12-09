import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Brackets, DataSource, EntityManager, In, Repository, SelectQueryBuilder } from 'typeorm';

import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { Calendar } from '../calendars/entities/calendar.entity';
import { CalendarForm } from '../calendars/entities/calendar-form.entity';
import { CalendarMember } from '../calendars/entities/calendar-member.entity';
import type { FormSchema } from '../forms/schema-validation/form-schema.types';
import { Membership } from '../memberships/entities/membership.entity';
import { CreateGroupBookingLinkDto } from './dto/create-group-booking-link.dto';
import {
  GroupBookingLinkCalendarDto,
  GroupBookingLinkResponseDto,
} from './dto/group-booking-link-response.dto';
import { PublicGroupBookingResponseDto } from './dto/public-group-booking.dto';
import { UpdateGroupBookingLinkDto } from './dto/update-group-booking-link.dto';
import { GroupBookingLink } from './entities/group-booking-link.entity';
import { GroupBookingLinkParticipant } from './entities/group-booking-link-participant.entity';
import { GroupBookingTitleMode } from './enums/group-booking-title-mode.enum';
import { isTimedBookingForm } from './utils/form-booking-mode';

const MANAGING_ORG_ROLES: OrganizationRole[] = [OrganizationRole.OWNER, OrganizationRole.ADMIN];
const HOST_CALENDAR_ROLES: CalendarRole[] = [CalendarRole.OWNER, CalendarRole.EDITOR];

interface AccessContext {
  userId: string;
  organizationRole: OrganizationRole | null;
}

@Injectable()
export class GroupBookingLinksService {
  constructor(
    @InjectRepository(GroupBookingLink)
    private readonly linkRepository: Repository<GroupBookingLink>,
    @InjectRepository(CalendarForm)
    private readonly calendarFormRepository: Repository<CalendarForm>,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,
    @InjectRepository(CalendarMember)
    private readonly calendarMemberRepository: Repository<CalendarMember>,
    @InjectRepository(Membership)
    private readonly membershipRepository: Repository<Membership>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  private toCalendarDto(calendar: Calendar): GroupBookingLinkCalendarDto {
    return {
      id: calendar.id,
      name: calendar.name,
      slug: calendar.slug,
      color: calendar.color ?? null,
      avatarUrl: calendar.avatar?.url ?? null,
      isActive: calendar.isActive,
    };
  }

  toResponse(link: GroupBookingLink, canManage: boolean): GroupBookingLinkResponseDto {
    const hostForm = link.hostCalendarForm;
    const participants = [...(link.participants ?? [])].sort((a, b) => a.position - b.position);

    return {
      id: link.id,
      token: link.token,
      hostCalendarForm: {
        id: hostForm.id,
        slug: hostForm.slug,
        formId: hostForm.form.id,
        formName: hostForm.form.name,
        isActive: hostForm.isActive,
        calendar: this.toCalendarDto(hostForm.calendar),
      },
      participants: participants.map((participant) => this.toCalendarDto(participant.calendar)),
      titleMode: link.titleMode,
      customTitle: link.customTitle,
      description: link.description,
      showAvatars: link.showAvatars,
      bookingCount: link.bookingCount,
      lastBookedAt: link.lastBookedAt,
      createdBy: link.createdBy
        ? {
            id: link.createdBy.id,
            email: link.createdBy.email,
            firstName: link.createdBy.firstName ?? null,
            lastName: link.createdBy.lastName ?? null,
          }
        : null,
      canManage,
      createdAt: link.createdAt,
      updatedAt: link.updatedAt,
    };
  }

  toPublicResponse(link: GroupBookingLink): PublicGroupBookingResponseDto {
    const calendarForm = link.hostCalendarForm;
    const host = calendarForm.calendar;
    const participants = [...(link.participants ?? [])].sort((a, b) => a.position - b.position);

    return {
      id: calendarForm.id,
      slug: calendarForm.slug,
      token: link.token,
      organization: { slug: host.organization.slug },
      calendar: {
        id: host.id,
        name: host.name,
        slug: host.slug,
        description: host.description,
        avatarUrl: host.avatar?.url ?? null,
      },
      confirmationRequired: calendarForm.confirmationRequired,
      form: {
        id: calendarForm.form.id,
        name: calendarForm.form.name,
        description: calendarForm.form.description,
        schema: calendarForm.form.schema,
        browserTitle: calendarForm.form.browserTitle ?? null,
        faviconUrl: calendarForm.form.favicon?.url ?? null,
        stepper: calendarForm.form.stepper,
      },
      group: {
        titleMode: link.titleMode,
        customTitle: link.customTitle,
        description: link.description,
        showAvatars: link.showAvatars,
        members: [
          { calendar: host, isHost: true },
          ...participants.map((participant) => ({
            calendar: participant.calendar,
            isHost: false,
          })),
        ].map(({ calendar, isHost }) => ({
          name: calendar.name,
          avatarUrl: calendar.avatar?.url ?? null,
          color: calendar.color ?? null,
          isHost,
        })),
      },
    };
  }

  private baseQuery(): SelectQueryBuilder<GroupBookingLink> {
    return this.linkRepository
      .createQueryBuilder('link')
      .innerJoinAndSelect('link.hostCalendarForm', 'hostForm')
      .innerJoinAndSelect('hostForm.form', 'form')
      .innerJoinAndSelect('hostForm.calendar', 'hostCalendar')
      .leftJoinAndSelect('hostCalendar.avatar', 'hostAvatar')
      .leftJoinAndSelect('link.participants', 'participant')
      .leftJoinAndSelect('participant.calendar', 'participantCalendar')
      .leftJoinAndSelect('participantCalendar.avatar', 'participantAvatar')
      .leftJoinAndSelect('link.createdBy', 'creator');
  }

  private applyVisibility(
    query: SelectQueryBuilder<GroupBookingLink>,
    access: AccessContext,
  ): SelectQueryBuilder<GroupBookingLink> {
    if (this.isOrgManager(access)) {
      return query;
    }

    return query.andWhere(
      new Brackets((visible) => {
        visible.where('creator.id = :viewerId', { viewerId: access.userId }).orWhere(
          `EXISTS (
            SELECT 1 FROM calendar_members viewer_member
            WHERE viewer_member."userId" = :viewerId
              AND (
                viewer_member."calendarId" = "hostCalendar"."id"
                OR viewer_member."calendarId" IN (
                  SELECT visible_participant."calendarId"
                  FROM group_booking_link_participants visible_participant
                  WHERE visible_participant."linkId" = "link"."id"
                )
              )
          )`,
          { viewerId: access.userId },
        );
      }),
    );
  }

  private isOrgManager(access: AccessContext): boolean {
    return access.organizationRole !== null && MANAGING_ORG_ROLES.includes(access.organizationRole);
  }

  private canManage(link: GroupBookingLink, access: AccessContext): boolean {
    return this.isOrgManager(access) || link.createdBy?.id === access.userId;
  }

  private async resolveAccess(organizationId: string, userId: string): Promise<AccessContext> {
    const membership = await this.membershipRepository.findOne({
      where: { user: { id: userId }, organization: { id: organizationId } },
    });
    return { userId, organizationRole: membership?.role ?? null };
  }

  private generateToken(): string {
    return randomBytes(12).toString('base64url');
  }

  private async generateUniqueToken(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const token = this.generateToken();
      const exists = await this.linkRepository.findOne({ where: { token }, withDeleted: true });
      if (!exists) return token;
    }
    throw new InternalServerErrorException('Failed to generate unique token');
  }

  private async loadHostCalendarForm(
    organizationId: string,
    calendarFormId: string,
    access: AccessContext,
  ): Promise<CalendarForm> {
    const calendarForm = await this.calendarFormRepository.findOne({
      where: { id: calendarFormId },
      relations: ['calendar', 'calendar.organization', 'form'],
    });

    if (!calendarForm || calendarForm.calendar?.organization?.id !== organizationId) {
      throw new NotFoundException('Calendar form not found');
    }

    if (!calendarForm.isActive || !calendarForm.calendar.isActive) {
      throw new BadRequestException('The selected form is not active');
    }

    if (!isTimedBookingForm(calendarForm.form?.schema as FormSchema | null)) {
      throw new BadRequestException(
        'Group booking links require a form with a date and time selection',
      );
    }

    if (!this.isOrgManager(access)) {
      const member = await this.calendarMemberRepository.findOne({
        where: { calendar: { id: calendarForm.calendar.id }, user: { id: access.userId } },
      });
      if (!member || !HOST_CALENDAR_ROLES.includes(member.role)) {
        throw new ForbiddenException(
          'You need to be an owner or editor of the host calendar to use its forms',
        );
      }
    }

    return calendarForm;
  }

  private async loadParticipantCalendars(
    organizationId: string,
    hostCalendarId: string,
    calendarIds: string[],
  ): Promise<Calendar[]> {
    const uniqueIds = [...new Set(calendarIds)];

    if (uniqueIds.includes(hostCalendarId)) {
      throw new BadRequestException('The host calendar cannot also be a participant');
    }

    const calendars = await this.calendarRepository.find({
      where: { id: In(uniqueIds), organization: { id: organizationId } },
    });

    if (calendars.length !== uniqueIds.length) {
      throw new BadRequestException('One or more participant calendars were not found');
    }

    if (calendars.some((calendar) => !calendar.isActive)) {
      throw new BadRequestException('All participant calendars must be active');
    }

    const byId = new Map(calendars.map((calendar) => [calendar.id, calendar]));
    return uniqueIds.map((id) => byId.get(id)!);
  }

  private resolveTitle(
    titleMode: GroupBookingTitleMode,
    customTitle: string | null | undefined,
  ): string | null {
    if (titleMode === GroupBookingTitleMode.AUTO) {
      return customTitle || null;
    }
    if (!customTitle) {
      throw new BadRequestException('A custom title is required when the title mode is custom');
    }
    return customTitle;
  }

  private async replaceParticipants(
    manager: EntityManager,
    linkId: string,
    calendars: Calendar[],
  ): Promise<void> {
    await manager.delete(GroupBookingLinkParticipant, { link: { id: linkId } });
    await manager.save(
      GroupBookingLinkParticipant,
      calendars.map((calendar, position) =>
        manager.create(GroupBookingLinkParticipant, {
          link: { id: linkId },
          calendar: { id: calendar.id },
          position,
        }),
      ),
    );
  }

  private async loadVisible(
    organizationId: string,
    id: string,
    access: AccessContext,
  ): Promise<GroupBookingLink> {
    const query = this.baseQuery()
      .where('link.id = :id', { id })
      .andWhere('link.organizationId = :organizationId', { organizationId });

    const link = await this.applyVisibility(query, access).getOne();
    if (!link) {
      throw new NotFoundException('Group booking link not found');
    }
    return link;
  }

  private async reload(id: string): Promise<GroupBookingLink> {
    const link = await this.baseQuery().where('link.id = :id', { id }).getOne();
    if (!link) {
      throw new NotFoundException('Group booking link not found');
    }
    return link;
  }

  async findActiveByToken(token: string): Promise<GroupBookingLink> {
    const link = await this.baseQuery()
      .innerJoinAndSelect('hostCalendar.organization', 'hostOrganization')
      .leftJoinAndSelect('form.favicon', 'formFavicon')
      .where('link.token = :token', { token })
      .getOne();

    const participants = link?.participants ?? [];
    if (
      !link ||
      !link.hostCalendarForm.isActive ||
      !link.hostCalendarForm.calendar.isActive ||
      participants.length === 0 ||
      participants.some((participant) => !participant.calendar.isActive)
    ) {
      throw new NotFoundException('Group booking link not found');
    }

    link.participants = [...participants].sort((a, b) => a.position - b.position);
    return link;
  }

  async findAll(organizationId: string, userId: string): Promise<GroupBookingLinkResponseDto[]> {
    const access = await this.resolveAccess(organizationId, userId);
    const query = this.baseQuery()
      .where('link.organizationId = :organizationId', { organizationId })
      .orderBy('link.createdAt', 'DESC')
      .addOrderBy('participant.position', 'ASC');

    const links = await this.applyVisibility(query, access).getMany();
    return links.map((link) => this.toResponse(link, this.canManage(link, access)));
  }

  async findOne(
    organizationId: string,
    id: string,
    userId: string,
  ): Promise<GroupBookingLinkResponseDto> {
    const access = await this.resolveAccess(organizationId, userId);
    const link = await this.loadVisible(organizationId, id, access);
    return this.toResponse(link, this.canManage(link, access));
  }

  async create(
    organizationId: string,
    dto: CreateGroupBookingLinkDto,
    userId: string,
  ): Promise<GroupBookingLinkResponseDto> {
    const access = await this.resolveAccess(organizationId, userId);
    const hostForm = await this.loadHostCalendarForm(
      organizationId,
      dto.hostCalendarFormId,
      access,
    );
    const participants = await this.loadParticipantCalendars(
      organizationId,
      hostForm.calendar.id,
      dto.participantCalendarIds,
    );
    const titleMode = dto.titleMode ?? GroupBookingTitleMode.AUTO;
    const customTitle = this.resolveTitle(titleMode, dto.customTitle);
    const token = await this.generateUniqueToken();

    const linkId = await this.dataSource.transaction(async (manager) => {
      const saved = await manager.save(
        GroupBookingLink,
        manager.create(GroupBookingLink, {
          organization: { id: organizationId },
          hostCalendarForm: { id: hostForm.id },
          token,
          titleMode,
          customTitle,
          description: dto.description || null,
          showAvatars: dto.showAvatars ?? true,
          createdBy: { id: userId },
        }),
      );
      await this.replaceParticipants(manager, saved.id, participants);
      return saved.id;
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.GROUP_BOOKING_LINK.CREATED,
      resourceType: 'group_booking_link',
      resourceId: linkId,
      resourceName: customTitle ?? hostForm.form.name,
      status: AuditStatus.SUCCESS,
      metadata: {
        organizationId,
        hostCalendarFormId: hostForm.id,
        participantCalendarIds: participants.map((calendar) => calendar.id),
      },
    });

    return this.toResponse(await this.reload(linkId), true);
  }

  async update(
    organizationId: string,
    id: string,
    dto: UpdateGroupBookingLinkDto,
    userId: string,
  ): Promise<GroupBookingLinkResponseDto> {
    const access = await this.resolveAccess(organizationId, userId);
    const link = await this.loadVisible(organizationId, id, access);

    if (!this.canManage(link, access)) {
      throw new ForbiddenException('Only the creator or an organization admin can edit this link');
    }

    const hostForm =
      dto.hostCalendarFormId && dto.hostCalendarFormId !== link.hostCalendarForm.id
        ? await this.loadHostCalendarForm(organizationId, dto.hostCalendarFormId, access)
        : link.hostCalendarForm;

    const participantIds =
      dto.participantCalendarIds ??
      [...link.participants]
        .sort((a, b) => a.position - b.position)
        .map((participant) => participant.calendar.id);
    const participantsChanged =
      dto.participantCalendarIds !== undefined || hostForm.id !== link.hostCalendarForm.id;
    const participants = participantsChanged
      ? await this.loadParticipantCalendars(organizationId, hostForm.calendar.id, participantIds)
      : null;

    const titleMode = dto.titleMode ?? link.titleMode;
    const customTitle = this.resolveTitle(
      titleMode,
      dto.customTitle !== undefined ? dto.customTitle : link.customTitle,
    );

    await this.dataSource.transaction(async (manager) => {
      await manager.update(GroupBookingLink, link.id, {
        hostCalendarForm: { id: hostForm.id },
        titleMode,
        customTitle,
        description: dto.description !== undefined ? dto.description || null : link.description,
        showAvatars: dto.showAvatars ?? link.showAvatars,
      });
      if (participants) {
        await this.replaceParticipants(manager, link.id, participants);
      }
    });

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.GROUP_BOOKING_LINK.UPDATED,
      resourceType: 'group_booking_link',
      resourceId: link.id,
      resourceName: customTitle ?? hostForm.form.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId, changes: Object.keys(dto) },
    });

    return this.toResponse(await this.reload(link.id), true);
  }

  async remove(organizationId: string, id: string, userId: string): Promise<void> {
    const access = await this.resolveAccess(organizationId, userId);
    const link = await this.loadVisible(organizationId, id, access);

    if (!this.canManage(link, access)) {
      throw new ForbiddenException(
        'Only the creator or an organization admin can delete this link',
      );
    }

    await this.linkRepository.softDelete(link.id);

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.GROUP_BOOKING_LINK.DELETED,
      resourceType: 'group_booking_link',
      resourceId: link.id,
      resourceName: link.customTitle ?? link.hostCalendarForm.form.name,
      status: AuditStatus.SUCCESS,
      metadata: { organizationId },
    });
  }
}
