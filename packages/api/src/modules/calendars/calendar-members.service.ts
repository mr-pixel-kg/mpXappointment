import {
  BadRequestException,
  ForbiddenException,
  forwardRef,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { paginate } from 'nestjs-typeorm-paginate';
import { Repository } from 'typeorm';

import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { MembershipsService } from '../memberships/memberships.service';
import { User } from '../users/entities/user.entity';
import { Calendar } from './entities/calendar.entity';
import { CalendarMember } from './entities/calendar-member.entity';
import { AddCalendarMemberDto } from './dto/add-calendar-member.dto';
import { CalendarMemberQueryDto, CalendarMemberSortField } from './dto/calendar-member-query.dto';
import { CalendarMemberResponseDto } from './dto/calendar-member-response.dto';
import { PaginatedCalendarMemberResponseDto } from './dto/paginated-calendar-member-response.dto';
import { UpdateCalendarMemberDto } from './dto/update-calendar-member.dto';

@Injectable()
export class CalendarMembersService {
  private readonly logger = new Logger(CalendarMembersService.name);

  constructor(
    @InjectRepository(CalendarMember)
    private readonly calendarMemberRepository: Repository<CalendarMember>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly auditService: AuditService,
  ) {}

  async findByCalendarPaginated(
    calendarId: string,
    query: CalendarMemberQueryDto,
  ): Promise<PaginatedCalendarMemberResponseDto> {
    const {
      page = 1,
      limit = 20,
      sort = CalendarMemberSortField.ROLE,
      order = SortOrder.ASC,
      search,
    } = query;

    const queryBuilder = this.calendarMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .where('member.calendarId = :calendarId', { calendarId });

    if (search?.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        '(LOWER(user.username) LIKE :search OR LOWER(user.email) LIKE :search)',
        { search: searchTerm },
      );
    }

    const sortField = this.getSortField(sort);
    const sortOrder = order === SortOrder.ASC ? 'ASC' : 'DESC';
    queryBuilder.orderBy(sortField, sortOrder);

    const result = await paginate<CalendarMember>(queryBuilder, { page, limit });

    const items: CalendarMemberResponseDto[] = result.items.map((member) => ({
      id: member.id,
      calendarId,
      user: this.mapUserResponse(member.user),
      role: member.role,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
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

  private mapUserResponse(user: User) {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      language: user.language,
      theme: user.theme,
      avatar: user.avatar
        ? {
            id: user.avatar.id,
            bucket: user.avatar.bucket,
            key: user.avatar.key,
            originalName: user.avatar.originalName,
            mimeType: user.avatar.mimeType,
            size: user.avatar.size,
            etag: user.avatar.etag,
            url: user.avatar.url,
            createdAt: user.avatar.createdAt,
            updatedAt: user.avatar.updatedAt,
          }
        : null,
      emailVerifiedAt: user.emailVerifiedAt,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      isEmailVerified: !!user.emailVerifiedAt,
    };
  }

  async addMember(
    calendar: Calendar,
    actorMember: CalendarMember | null,
    actorUserId: string,
    dto: AddCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    if (dto.role === CalendarRole.OWNER && actorMember?.role !== CalendarRole.OWNER) {
      throw new ForbiddenException('Only the calendar owner can assign owner role');
    }

    const orgMembership = await this.membershipsService.findByUserAndOrg(
      dto.userId,
      calendar.organization.id,
    );
    if (!orgMembership) {
      throw new BadRequestException('User must be a member of the organization');
    }

    const existingMember = await this.calendarMemberRepository
      .createQueryBuilder('member')
      .where('member.calendarId = :calendarId', { calendarId: calendar.id })
      .andWhere('member.userId = :userId', { userId: dto.userId })
      .getOne();

    if (existingMember) {
      throw new BadRequestException('User is already a member of this calendar');
    }

    const member = this.calendarMemberRepository.create({
      calendar: { id: calendar.id },
      user: { id: dto.userId },
      role: dto.role || CalendarRole.VIEWER,
    });

    const savedMember = await this.calendarMemberRepository.save(member);

    this.logger.debug(`Calendar member added: ${dto.userId} to calendar: ${calendar.id}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.MEMBER_ADDED,
      resourceType: 'calendar_member',
      resourceId: savedMember.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId: calendar.id,
        addedUserId: dto.userId,
        role: savedMember.role,
      },
    });

    const memberWithRelations = await this.findByIdWithRelations(savedMember.id);

    return {
      id: memberWithRelations.id,
      calendarId: calendar.id,
      user: this.mapUserResponse(memberWithRelations.user),
      role: memberWithRelations.role,
      createdAt: memberWithRelations.createdAt,
      updatedAt: memberWithRelations.updatedAt,
    };
  }

  async updateMemberRole(
    calendarId: string,
    memberId: string,
    actorMember: CalendarMember | null,
    actorUserId: string,
    dto: UpdateCalendarMemberDto,
  ): Promise<CalendarMemberResponseDto> {
    const targetMember = await this.calendarMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .where('member.id = :memberId', { memberId })
      .andWhere('member.calendarId = :calendarId', { calendarId })
      .getOne();

    if (!targetMember) {
      throw new NotFoundException('Calendar member not found');
    }

    if (targetMember.user.id === actorUserId) {
      throw new BadRequestException('Cannot change your own role');
    }

    if (targetMember.role === CalendarRole.OWNER || dto.role === CalendarRole.OWNER) {
      if (actorMember?.role !== CalendarRole.OWNER) {
        throw new ForbiddenException('Only the calendar owner can modify owner roles');
      }
    }

    const oldRole = targetMember.role;
    targetMember.role = dto.role;

    const updatedMember = await this.calendarMemberRepository.save(targetMember);

    this.logger.debug(`Calendar member role updated: ${memberId} to ${dto.role}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.MEMBER_UPDATED,
      resourceType: 'calendar_member',
      resourceId: memberId,
      status: AuditStatus.SUCCESS,
      changes: { role: { old: oldRole, new: dto.role } },
      metadata: { calendarId, targetUserId: targetMember.user.id },
    });

    return {
      id: updatedMember.id,
      calendarId,
      user: this.mapUserResponse(updatedMember.user),
      role: updatedMember.role,
      createdAt: updatedMember.createdAt,
      updatedAt: updatedMember.updatedAt,
    };
  }

  async removeMember(calendarId: string, memberId: string, actorUserId: string): Promise<void> {
    const targetMember = await this.calendarMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.id = :memberId', { memberId })
      .andWhere('member.calendarId = :calendarId', { calendarId })
      .getOne();

    if (!targetMember) {
      throw new NotFoundException('Calendar member not found');
    }

    if (targetMember.role === CalendarRole.OWNER) {
      throw new ForbiddenException('Cannot remove the calendar owner');
    }

    if (targetMember.user.id === actorUserId) {
      throw new BadRequestException('Cannot remove yourself. Use the leave endpoint.');
    }

    await this.calendarMemberRepository.delete(memberId);

    this.logger.debug(`Calendar member removed: ${memberId} from calendar: ${calendarId}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.MEMBER_REMOVED,
      resourceType: 'calendar_member',
      resourceId: memberId,
      status: AuditStatus.SUCCESS,
      metadata: {
        calendarId,
        removedUserId: targetMember.user.id,
        removedRole: targetMember.role,
      },
    });
  }

  async leave(calendarId: string, userId: string): Promise<void> {
    const membership = await this.calendarMemberRepository
      .createQueryBuilder('member')
      .where('member.calendarId = :calendarId', { calendarId })
      .andWhere('member.userId = :userId', { userId })
      .getOne();

    if (!membership) {
      throw new NotFoundException('You are not a member of this calendar');
    }

    if (membership.role === CalendarRole.OWNER) {
      throw new ForbiddenException('Owner cannot leave the calendar. Transfer ownership first.');
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.CALENDAR.MEMBER_LEFT,
      resourceType: 'calendar_member',
      resourceId: membership.id,
      status: AuditStatus.SUCCESS,
      metadata: { calendarId, role: membership.role },
    });

    await this.calendarMemberRepository.delete(membership.id);

    this.logger.debug(`User ${userId} left calendar: ${calendarId}`);
  }

  async findMemberByUserId(calendarId: string, userId: string): Promise<CalendarMember | null> {
    return this.calendarMemberRepository
      .createQueryBuilder('member')
      .where('member.calendarId = :calendarId', { calendarId })
      .andWhere('member.userId = :userId', { userId })
      .getOne();
  }

  async getCalendarOwners(calendarId: string): Promise<User[]> {
    const members = await this.calendarMemberRepository.find({
      where: {
        calendar: { id: calendarId },
        role: CalendarRole.OWNER,
      },
      relations: ['user'],
    });
    return members.map((m) => m.user);
  }

  private async findByIdWithRelations(id: string): Promise<CalendarMember> {
    const member = await this.calendarMemberRepository.findOne({
      where: { id },
      relations: ['user', 'user.avatar'],
    });

    if (!member) {
      throw new NotFoundException('Calendar member not found');
    }

    return member;
  }

  private getSortField(sort: CalendarMemberSortField): string {
    switch (sort) {
      case CalendarMemberSortField.CREATED_AT:
        return 'member.createdAt';
      case CalendarMemberSortField.NAME:
        return 'user.username';
      case CalendarMemberSortField.ROLE:
      default:
        return 'member.role';
    }
  }
}
