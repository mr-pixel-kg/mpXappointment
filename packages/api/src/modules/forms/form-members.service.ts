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

import { FormRole } from '../../common/enums/form-role.enum';
import { SortOrder } from '../../common/enums/sort-order.enum';
import { AuditService } from '../audit/audit.service';
import { ActorType, AuditStatus, EventTypes } from '../audit/constants/audit.constants';
import { MembershipsService } from '../memberships/memberships.service';
import { User } from '../users/entities/user.entity';
import { Form } from './entities/form.entity';
import { FormMember } from './entities/form-member.entity';
import { AddFormMemberDto } from './dto/add-form-member.dto';
import { FormMemberQueryDto, FormMemberSortField } from './dto/form-member-query.dto';
import { FormMemberResponseDto } from './dto/form-member-response.dto';
import { PaginatedFormMemberResponseDto } from './dto/paginated-form-member-response.dto';
import { UpdateFormMemberDto } from './dto/update-form-member.dto';

@Injectable()
export class FormMembersService {
  private readonly logger = new Logger(FormMembersService.name);

  constructor(
    @InjectRepository(FormMember)
    private readonly formMemberRepository: Repository<FormMember>,
    @Inject(forwardRef(() => MembershipsService))
    private readonly membershipsService: MembershipsService,
    private readonly auditService: AuditService,
  ) {}

  async findByFormPaginated(
    formId: string,
    query: FormMemberQueryDto,
  ): Promise<PaginatedFormMemberResponseDto> {
    const {
      page = 1,
      limit = 20,
      sort = FormMemberSortField.ROLE,
      order = SortOrder.ASC,
      search,
    } = query;

    const queryBuilder = this.formMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .where('member.formId = :formId', { formId });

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

    const result = await paginate<FormMember>(queryBuilder, { page, limit });

    const items: FormMemberResponseDto[] = result.items.map((member) => ({
      id: member.id,
      formId,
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
    form: Form,
    actorMember: FormMember | null,
    actorUserId: string,
    dto: AddFormMemberDto,
  ): Promise<FormMemberResponseDto> {
    if (dto.role === FormRole.OWNER && actorMember?.role !== FormRole.OWNER) {
      throw new ForbiddenException('Only the form owner can assign owner role');
    }

    const orgMembership = await this.membershipsService.findByUserAndOrg(
      dto.userId,
      form.organization.id,
    );
    if (!orgMembership) {
      throw new BadRequestException('User must be a member of the organization');
    }

    const existingMember = await this.formMemberRepository
      .createQueryBuilder('member')
      .where('member.formId = :formId', { formId: form.id })
      .andWhere('member.userId = :userId', { userId: dto.userId })
      .getOne();

    if (existingMember) {
      throw new BadRequestException('User is already a member of this form');
    }

    const member = this.formMemberRepository.create({
      form: { id: form.id },
      user: { id: dto.userId },
      role: dto.role || FormRole.VIEWER,
    });

    const savedMember = await this.formMemberRepository.save(member);

    this.logger.debug(`Form member added: ${dto.userId} to form: ${form.id}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.MEMBER_ADDED,
      resourceType: 'form_member',
      resourceId: savedMember.id,
      status: AuditStatus.SUCCESS,
      metadata: {
        formId: form.id,
        addedUserId: dto.userId,
        role: savedMember.role,
      },
    });

    const memberWithRelations = await this.findByIdWithRelations(savedMember.id);

    return {
      id: memberWithRelations.id,
      formId: form.id,
      user: this.mapUserResponse(memberWithRelations.user),
      role: memberWithRelations.role,
      createdAt: memberWithRelations.createdAt,
      updatedAt: memberWithRelations.updatedAt,
    };
  }

  async updateMemberRole(
    formId: string,
    memberId: string,
    actorMember: FormMember | null,
    actorUserId: string,
    dto: UpdateFormMemberDto,
  ): Promise<FormMemberResponseDto> {
    const targetMember = await this.formMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .leftJoinAndSelect('user.avatar', 'avatar')
      .where('member.id = :memberId', { memberId })
      .andWhere('member.formId = :formId', { formId })
      .getOne();

    if (!targetMember) {
      throw new NotFoundException('Form member not found');
    }

    if (targetMember.user.id === actorUserId) {
      throw new BadRequestException('Cannot change your own role');
    }

    if (targetMember.role === FormRole.OWNER || dto.role === FormRole.OWNER) {
      if (actorMember?.role !== FormRole.OWNER) {
        throw new ForbiddenException('Only the form owner can modify owner roles');
      }
    }

    const oldRole = targetMember.role;
    targetMember.role = dto.role;

    const updatedMember = await this.formMemberRepository.save(targetMember);

    this.logger.debug(`Form member role updated: ${memberId} to ${dto.role}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.MEMBER_UPDATED,
      resourceType: 'form_member',
      resourceId: memberId,
      status: AuditStatus.SUCCESS,
      changes: { role: { old: oldRole, new: dto.role } },
      metadata: { formId, targetUserId: targetMember.user.id },
    });

    return {
      id: updatedMember.id,
      formId,
      user: this.mapUserResponse(updatedMember.user),
      role: updatedMember.role,
      createdAt: updatedMember.createdAt,
      updatedAt: updatedMember.updatedAt,
    };
  }

  async removeMember(formId: string, memberId: string, actorUserId: string): Promise<void> {
    const targetMember = await this.formMemberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.id = :memberId', { memberId })
      .andWhere('member.formId = :formId', { formId })
      .getOne();

    if (!targetMember) {
      throw new NotFoundException('Form member not found');
    }

    if (targetMember.role === FormRole.OWNER) {
      throw new ForbiddenException('Cannot remove the form owner');
    }

    if (targetMember.user.id === actorUserId) {
      throw new BadRequestException('Cannot remove yourself. Use the leave endpoint.');
    }

    await this.formMemberRepository.delete(memberId);

    this.logger.debug(`Form member removed: ${memberId} from form: ${formId}`);

    this.auditService.log({
      actorId: actorUserId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.MEMBER_REMOVED,
      resourceType: 'form_member',
      resourceId: memberId,
      status: AuditStatus.SUCCESS,
      metadata: {
        formId,
        removedUserId: targetMember.user.id,
        removedRole: targetMember.role,
      },
    });
  }

  async leave(formId: string, userId: string): Promise<void> {
    const membership = await this.formMemberRepository
      .createQueryBuilder('member')
      .where('member.formId = :formId', { formId })
      .andWhere('member.userId = :userId', { userId })
      .getOne();

    if (!membership) {
      throw new NotFoundException('You are not a member of this form');
    }

    if (membership.role === FormRole.OWNER) {
      throw new ForbiddenException('Owner cannot leave the form. Transfer ownership first.');
    }

    this.auditService.log({
      actorId: userId,
      actorType: ActorType.USER,
      eventType: EventTypes.FORM.MEMBER_LEFT,
      resourceType: 'form_member',
      resourceId: membership.id,
      status: AuditStatus.SUCCESS,
      metadata: { formId, role: membership.role },
    });

    await this.formMemberRepository.delete(membership.id);

    this.logger.debug(`User ${userId} left form: ${formId}`);
  }

  async findMemberByUserId(formId: string, userId: string): Promise<FormMember | null> {
    return this.formMemberRepository
      .createQueryBuilder('member')
      .where('member.formId = :formId', { formId })
      .andWhere('member.userId = :userId', { userId })
      .getOne();
  }

  private async findByIdWithRelations(id: string): Promise<FormMember> {
    const member = await this.formMemberRepository.findOne({
      where: { id },
      relations: ['user', 'user.avatar'],
    });

    if (!member) {
      throw new NotFoundException('Form member not found');
    }

    return member;
  }

  private getSortField(sort: FormMemberSortField): string {
    switch (sort) {
      case FormMemberSortField.CREATED_AT:
        return 'member.createdAt';
      case FormMemberSortField.NAME:
        return 'user.username';
      case FormMemberSortField.ROLE:
      default:
        return 'member.role';
    }
  }
}
