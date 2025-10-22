import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PinoLogger, InjectPinoLogger } from 'nestjs-pino';

import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Calendar } from './entities/calendar.entity';
import { CreateCalendarDto } from './dto/create-calendar.dto';
import { UpdateCalendarDto } from './dto/update-calendar.dto';
import { Organization } from '@/modules/organizations/entities/organization.entity';
import {
  paginate,
  PaginateConfig,
  Paginated,
  PaginateQuery,
} from 'nestjs-paginate';
import {
  Contributor,
  ContributorRole,
} from '@/modules/calendars/entities/contributor.entity';
import { Membership } from '@/modules/memberships/entities/membership.entity';
import sharp from 'sharp';
import { FileStorageService } from '@/file-storage/file-storage.service';
import { CalendarIcon } from '@/modules/calendars/entities/calendar-icon.entity';
import { CreateNotificationDto } from '@/modules/notifications/dto/create-notification.dto';
import {
  NotificationPriority,
  NotificationType,
} from '@/modules/notifications/entities/notification.entity';
import { NotificationsService } from '@/modules/notifications/notifications.service';
import { MembershipsService } from '@/modules/memberships/memberships.service';
import { MembershipRole } from '@/modules/memberships/enums/membership-role.enum';
import { FormsService } from '@/modules/forms/services/forms.service';
import { MailService } from '@/mail/mail.service';
import slugify from 'slugify';

@Injectable()
export class CalendarsService {
  constructor(
    @InjectPinoLogger(CalendarsService.name)
    private readonly logger: PinoLogger,
    @InjectRepository(Calendar)
    private readonly calendarRepository: Repository<Calendar>,

    @InjectRepository(Contributor)
    private readonly contributorRepository: Repository<Contributor>,
    private readonly fileStorageService: FileStorageService,
    private readonly membershipsService: MembershipsService,
    private readonly notificationsService: NotificationsService,
    @InjectRepository(CalendarIcon)
    private readonly calendarIconRepository: Repository<CalendarIcon>,
    private readonly formsService: FormsService,
    private readonly mailService: MailService,
  ) {}

  async create(
    createCalendarDto: CreateCalendarDto,
    organizationId: string,
    membership: Membership,
  ): Promise<Calendar> {
    if (!membership.user) {
      throw new BadRequestException(
        'Cannot create calendar: membership must have an active user',
      );
    }
    const baseSlug =
      createCalendarDto.slug ||
      slugify(createCalendarDto.name, { lower: true, strict: true });

    let uniqueSlug = baseSlug;
    let counter = 1;

    while (
      await this.calendarRepository.findOne({
        where: {
          slug: uniqueSlug,
          organization: { id: organizationId },
        },
      })
    ) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter++;
    }

    const calendar = this.calendarRepository.create({
      ...createCalendarDto,
      slug: uniqueSlug,
      organization: { id: organizationId },
    });

    const savedCalendar = await this.calendarRepository.save(calendar);

    const contributor = this.contributorRepository.create({
      calendar: savedCalendar,
      membership,
      role: ContributorRole.CREATOR,
    });

    await this.contributorRepository.save(contributor);

    const newCalendar: Calendar = await this.calendarRepository.findOneOrFail({
      where: { id: savedCalendar.id },
      relations: ['contributors', 'contributors.membership'],
    });

    const newCalendarNotificationDto = new CreateNotificationDto();
    newCalendarNotificationDto.type = NotificationType.ORGANIZATION;
    newCalendarNotificationDto.title = `A new Calendar got created named ${newCalendar.name}`;
    newCalendarNotificationDto.message = `The Member ${membership.user.firstName} ${membership.user.lastName} created a new Calendar called ${newCalendar.name}, this can effect the monthly costs based on count of calendars`;
    newCalendarNotificationDto.priority = NotificationPriority.HIGH;
    newCalendarNotificationDto.payload = {
      calendarId: newCalendar.id,
      organizationId,
      createdBy: {
        firstName: membership.user.firstName,
        lastName: membership.user.lastName,
        userId: membership.user.id,
        membershipId: membership.id,
      },
    };

    const privilagedMembers =
      await this.membershipsService.getPrivilegedMembers(
        calendar.organization.id,
      );
    for (const member of privilagedMembers) {
      await this.notificationsService.createNotification(
        newCalendarNotificationDto,
        member,
      );
    }
    return newCalendar;
  }
  async getAllTagsForOrganization(organizationId: string): Promise<string[]> {
    const rawResults = await this.calendarRepository
      .createQueryBuilder('calendar')
      .select('DISTINCT UNNEST(calendar.tags)', 'tag')
      .where('calendar.organization.id = :organizationId', { organizationId })
      .andWhere('calendar.tags IS NOT NULL')
      .getRawMany();

    return rawResults.map((row) => row.tag);
  }
  async findAll(
    query: PaginateQuery,
    organization: Organization,
    membership: Membership,
  ): Promise<Paginated<Calendar>> {
    const isAdmin = [MembershipRole.ADMIN, MembershipRole.OWNER].includes(
      membership.role,
    );

    const baseOptions: PaginateConfig<Calendar> = {
      relations: [
        'contributors',
        'contributors.membership.user',
        'contributors.membership.user.profilePicture',
        'form',
        'icon',
        'icon.calendar',
        'icon.calendar.organization',
      ],
      sortableColumns: ['id', 'name', 'createdAt', 'updatedAt'],
      searchableColumns: ['name'],
      defaultSortBy: [['createdAt', 'DESC']],
      nullSort: 'last',
    };

    if (isAdmin) {
      return paginate(query, this.calendarRepository, {
        ...baseOptions,
        where: { organization: { id: organization.id } },
      });
    }

    const queryBuilder = this.calendarRepository
      .createQueryBuilder('calendar')
      .leftJoinAndSelect('calendar.contributors', 'contributors')
      .leftJoinAndSelect('contributors.membership', 'membership')
      .leftJoinAndSelect('membership.user', 'user')
      .leftJoinAndSelect('user.profilePicture', 'profilePicture')
      .leftJoinAndSelect('calendar.form', 'form')
      .leftJoinAndSelect('calendar.icon', 'icon')
      .leftJoinAndSelect('icon.calendar', 'iconCalendar')
      .leftJoinAndSelect('iconCalendar.organization', 'iconOrganization')
      .where('calendar.organization.id = :organizationId', {
        organizationId: organization.id,
      })
      .andWhere(
        '(calendar.isPublic = true OR contributors.membership.id = :membershipId)',
        { membershipId: membership.id },
      )
      .orderBy('calendar.createdAt', 'DESC');

    return paginate(query, queryBuilder, baseOptions);
  }

  async findOneWithOrganization(calendarId: string): Promise<Calendar | null> {
    return this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['organization'],
    });
  }

  async findById(id: string): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: {
        id,
      },
      relations: {
        organization: true,
        form: true,
        icon: {
          calendar: {
            organization: true,
          },
        },
        contributors: {
          membership: {
            user: {
              profilePicture: true,
            },
          },
        },
      },
    });

    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }
  async findOne(id: string, organization: Organization): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: {
        id,
        organization: { id: organization.id },
      },
      relations: [
        'contributors',
        'organization',
        'contributors.membership',
        'contributors.membership.user',
        'form',
        'icon',
        'icon.calendar',
        'icon.calendar.organization',
      ],
    });
    if (!calendar) {
      throw new NotFoundException('Calendar not found');
    }

    return calendar;
  }
  async addContributor(
    calendarId: string,
    membershipId: string,
    role: ContributorRole = ContributorRole.CONTRIBUTOR,
    invitee: Contributor,
  ): Promise<Contributor> {
    if (!invitee.membership.user) {
      throw new BadRequestException(
        'Cannot add contributor: invitee membership must have an active user',
      );
    }
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId },
      relations: ['contributors'],
    });
    if (!calendar) throw new NotFoundException('Calendar not found');

    const existing = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendarId },
        membership: { id: membershipId },
      },
    });

    if (existing) {
      throw new ConflictException('This membership is already a contributor');
    }

    const contributor = this.contributorRepository.create({
      calendar,
      membership: { id: membershipId },
      role,
    });

    let newContributor = await this.contributorRepository.save(contributor);
    newContributor = await this.contributorRepository.findOneOrFail({
      where: { id: newContributor.id },
      relations: ['calendar', 'membership', 'membership.user'],
    });

    if (!newContributor.membership.user) {
      throw new BadRequestException(
        'Cannot create notification: contributor membership must have an active user',
      );
    }

    const newContributorNotificationDto = new CreateNotificationDto();
    newContributorNotificationDto.type = NotificationType.ORGANIZATION;
    newContributorNotificationDto.title = `A new contributor ${newContributor.membership.user.firstName} ${newContributor.membership.user.lastName}`;
    newContributorNotificationDto.message = `${newContributor.membership.user.firstName} ${newContributor.membership.user.lastName} got added to your maintained calendar named ${newContributor.calendar.name} by ${invitee.membership.user.firstName} ${invitee.membership.user.lastName} and got the role ${newContributor.role}`;
    newContributorNotificationDto.priority = NotificationPriority.HIGH;
    newContributorNotificationDto.payload = {
      contributorId: newContributor.id,
      contributorMembershipId: newContributor.membership.id,
      contributorUser: {
        id: newContributor.membership.user.id,
        firstName: newContributor.membership.user.firstName,
        lastName: newContributor.membership.user.lastName,
        profilePicture: newContributor.membership.user.profilePicture,
      },
      createdBy: {
        firstName: invitee.membership.user.firstName,
        lastName: invitee.membership.user.lastName,
        userId: invitee.membership.user.id,
        membershipId: invitee.membership.id,
      },
    };

    const privilegedContributor = await this.getPrivilegedContributorsCalendar(
      calendar.id,
    );
    for (const contributor of privilegedContributor) {
      await this.notificationsService.createNotification(
        newContributorNotificationDto,
        contributor.membership,
      );
    }

    try {
      await this.mailService.sendCalendarShared(
        {
          firstName: newContributor.membership.user.firstName,
          email: newContributor.membership.user.email,
        },
        {
          firstName: invitee.membership.user.firstName,
          lastName: invitee.membership.user.lastName,
          email: invitee.membership.user.email,
        },
        {
          name: calendar.name,
          description: calendar.description,
        },
        newContributor.role || ContributorRole.CONTRIBUTOR,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send calendar shared email: ${error.message}`,
      );
    }

    return newContributor;
  }

  async updateContributorRole(
    calendarId: string,
    targetMembershipId: string,
    requester: Membership,
    newRole: ContributorRole,
  ): Promise<Contributor> {
    if (!requester.user) {
      throw new BadRequestException(
        'Cannot update contributor role: requester membership must have an active user',
      );
    }
    const requesterContributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendarId },
        membership: { id: requester.id },
      },
    });
    if (!requesterContributor)
      throw new ForbiddenException(
        'You are not a contributor of this calendar',
      );

    const targetContributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendarId },
        membership: { id: targetMembershipId },
      },
      relations: ['membership', 'membership.user', 'calendar'],
    });
    if (!targetContributor)
      throw new NotFoundException('Target contributor not found');

    if (!targetContributor.membership.user) {
      throw new BadRequestException(
        'Cannot update contributor role: target membership must have an active user',
      );
    }

    if (requesterContributor.role === ContributorRole.CONTRIBUTOR) {
      throw new ForbiddenException('Contributors cannot update roles');
    }

    if (
      requesterContributor.role === ContributorRole.MANAGER &&
      newRole !== ContributorRole.CONTRIBUTOR
    ) {
      throw new ForbiddenException(
        'Managers can only assign contributor roles',
      );
    }

    targetContributor.role = newRole;
    const updatedContributor =
      await this.contributorRepository.save(targetContributor);

    const notification = new CreateNotificationDto();
    notification.type = NotificationType.ORGANIZATION;
    notification.title = `Role updated for ${targetContributor.membership.user.firstName} ${targetContributor.membership.user.lastName}`;
    notification.message = `${targetContributor.membership.user.firstName} ${targetContributor.membership.user.lastName}'s role was changed to ${newRole} by ${requester.user.firstName} ${requester.user.lastName}`;
    notification.priority = NotificationPriority.NORMAL;
    notification.payload = {
      calendarId,
      contributorId: targetContributor.id,
      updatedBy: {
        userId: requester.user.id,
        firstName: requester.user.firstName,
        lastName: requester.user.lastName,
      },
    };

    const privileged = await this.getPrivilegedContributorsCalendar(calendarId);
    for (const contributor of privileged) {
      await this.notificationsService.createNotification(
        notification,
        contributor.membership,
      );
    }

    return updatedContributor;
  }

  async removeContributor(
    calendarId: string,
    targetMembershipId: string,
    requester: Membership,
  ): Promise<void> {
    if (!requester.user) {
      throw new BadRequestException(
        'Cannot remove contributor: requester membership must have an active user',
      );
    }
    const requesterContributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendarId },
        membership: { id: requester.id },
      },
    });
    if (!requesterContributor)
      throw new ForbiddenException('You are not a contributor');

    const targetContributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendarId },
        membership: { id: targetMembershipId },
      },
      relations: ['membership', 'membership.user', 'calendar'],
    });

    if (!targetContributor)
      throw new NotFoundException('Contributor not found');

    if (!targetContributor.membership.user) {
      throw new BadRequestException(
        'Cannot remove contributor: target membership must have an active user',
      );
    }

    if (requesterContributor.role === ContributorRole.CONTRIBUTOR) {
      throw new ForbiddenException(
        'You are not allowed to remove contributors',
      );
    }

    if (
      requesterContributor.role === ContributorRole.MANAGER &&
      targetContributor.role !== ContributorRole.CONTRIBUTOR
    ) {
      throw new ForbiddenException('Managers can only remove contributors');
    }

    await this.contributorRepository.remove(targetContributor);

    const notification = new CreateNotificationDto();
    notification.type = NotificationType.ORGANIZATION;
    notification.title = `Contributor removed`;
    notification.message = `${targetContributor.membership.user.firstName} ${targetContributor.membership.user.lastName} was removed from the calendar ${targetContributor.calendar.name} by ${requester.user.firstName} ${requester.user.lastName}`;
    notification.priority = NotificationPriority.HIGH;
    notification.payload = {
      calendarId,
      removedContributor: {
        id: targetContributor.membership.id,
        userId: targetContributor.membership.user.id,
        name: `${targetContributor.membership.user.firstName} ${targetContributor.membership.user.lastName}`,
      },
    };

    const privileged = await this.getPrivilegedContributorsCalendar(calendarId);
    for (const contributor of privileged) {
      await this.notificationsService.createNotification(
        notification,
        contributor.membership,
      );
    }
  }

  async update(
    id: string,
    updateCalendarDto: UpdateCalendarDto,
    organization: Organization,
  ): Promise<Calendar> {
    const calendar = await this.findOne(id, organization);

    if (updateCalendarDto.slug && updateCalendarDto.slug !== calendar.slug) {
      const existingCalendar = await this.calendarRepository.findOne({
        where: {
          slug: updateCalendarDto.slug,
          organization: { id: organization.id },
        },
      });

      if (existingCalendar) {
        throw new ConflictException(
          `Calendar with slug "${updateCalendarDto.slug}" already exists in this organization`,
        );
      }
    }

    Object.assign(calendar, updateCalendarDto);
    const updated = await this.calendarRepository.save(calendar);

    const notification = new CreateNotificationDto();
    notification.type = NotificationType.ORGANIZATION;
    notification.title = `Calendar updated`;
    notification.message = `Calendar "${calendar.name}" was updated`;
    notification.priority = NotificationPriority.LOW;
    notification.payload = {
      calendarId: id,
      updatedFields: Object.keys(updateCalendarDto),
    };

    const privileged = await this.getPrivilegedContributorsCalendar(id);
    for (const contributor of privileged) {
      await this.notificationsService.createNotification(
        notification,
        contributor.membership,
      );
    }

    return updated;
  }

  async remove(id: string, organization: Organization): Promise<void> {
    const calendar = await this.findOne(id, organization);
    await this.calendarRepository.remove(calendar);
  }

  async updateCalendarIcon(
    organizationId: string,
    calendarId: string,
    userId: string,
    file: Express.Multer.File,
  ): Promise<Calendar> {
    const calendar = await this.calendarRepository.findOne({
      where: { id: calendarId, organization: { id: organizationId } },
      relations: ['icon', 'organization'],
    });

    if (!calendar) throw new NotFoundException('Calendar not found');
    if (!file.mimetype.startsWith('image/')) {
      throw new BadRequestException('Only image files are allowed');
    }

    const processedBuffer = await sharp(file.buffer)
      .resize(512, 512, { fit: 'cover' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const filePath = `organizations/${organizationId}/calendars/${calendarId}/icon.jpeg`;

    if (calendar.icon) {
      try {
        await this.fileStorageService.deleteFile(calendar.icon.filePath);
      } catch (err) {
        this.logger.warn(`Failed to delete old icon: ${err.message}`);
      }
      await this.calendarIconRepository.remove(calendar.icon);
    }

    await this.fileStorageService.uploadFile(
      filePath,
      processedBuffer,
      'image/jpeg',
    );

    const newIcon = this.calendarIconRepository.create({
      filePath,
      fileName: file.originalname,
      mimeType: 'image/jpeg',
      fileSize: processedBuffer.length,
      uploadedBy: { id: userId },
      calendar: { id: calendarId },
    });

    await this.calendarIconRepository.save(newIcon);
    calendar.icon = newIcon;
    await this.calendarRepository.save(calendar);

    const notification = new CreateNotificationDto();
    notification.type = NotificationType.ORGANIZATION;
    notification.title = `Calendar icon updated`;
    notification.message = `The icon for calendar "${calendar.name}" has been updated.`;
    notification.priority = NotificationPriority.LOW;
    notification.payload = { calendarId: calendar.id, iconPath: filePath };

    const privileged = await this.getPrivilegedContributorsCalendar(calendarId);
    for (const contributor of privileged) {
      await this.notificationsService.createNotification(
        notification,
        contributor.membership,
      );
    }

    return this.findById(calendar.id);
  }

  async getCalendarIcon(
    organizationId: string,
    calendarId: string,
    iconId: string,
  ): Promise<CalendarIcon> {
    const icon = await this.calendarIconRepository.findOne({
      where: {
        id: iconId,
        calendar: {
          id: calendarId,
          organization: { id: organizationId },
        },
      },
      relations: ['calendar', 'calendar.organization'],
    });

    if (!icon) throw new NotFoundException('Calendar icon not found');
    return icon;
  }
  getCalendarIconStream(filePath: string) {
    return this.fileStorageService.getFile(filePath);
  }

  async getPrivilegedContributorsCalendar(
    calendarId: string,
  ): Promise<Contributor[]> {
    return this.contributorRepository.find({
      where: {
        calendar: { id: calendarId },
        role: In([ContributorRole.CREATOR, ContributorRole.MANAGER]),
      },
      relations: ['membership', 'calendar', 'membership.user'],
      order: {
        role: 'ASC',
      },
    });
  }

  async checkCalendarAccess(
    calendar: Calendar,
    membership: Membership,
  ): Promise<ContributorRole | null> {
    const contributor = await this.contributorRepository.findOne({
      where: {
        calendar: { id: calendar.id },
        membership: { id: membership.id },
      },
    });

    if (contributor) {
      return contributor.role ?? ContributorRole.CONTRIBUTOR;
    }

    const isOwnerOrAdmin = [
      MembershipRole.OWNER,
      MembershipRole.ADMIN,
    ].includes(membership.role);

    if (isOwnerOrAdmin) {
      return ContributorRole.SPECTATOR;
    }

    if (calendar.isPublic) {
      return ContributorRole.SPECTATOR;
    }

    return null;
  }

  async assignForm(
    calendarId: string,
    formId: string | null | undefined,
    organization: Organization,
  ): Promise<Calendar> {
    const calendar = await this.findOne(calendarId, organization);

    if (formId) {
      const form = await this.formsService.findById(formId);
      if (form.organization.id !== organization.id) {
        throw new ForbiddenException(
          'Form does not belong to this organization',
        );
      }
      calendar.form = form;
    } else {
      calendar.form = null;
    }

    const updated = await this.calendarRepository.save(calendar);

    const notification = new CreateNotificationDto();
    notification.type = NotificationType.ORGANIZATION;
    notification.title = formId ? 'Form assigned' : 'Form removed';
    notification.message = formId
      ? `Form has been assigned to calendar "${calendar.name}".`
      : `Form has been removed from calendar "${calendar.name}".`;
    notification.priority = NotificationPriority.LOW;
    notification.payload = {
      calendarId,
      formId,
      updatedFields: ['form'],
    };

    const privileged = await this.getPrivilegedContributorsCalendar(calendarId);
    for (const contributor of privileged) {
      await this.notificationsService.createNotification(
        notification,
        contributor.membership,
      );
    }

    return this.findById(updated.id);
  }
}
