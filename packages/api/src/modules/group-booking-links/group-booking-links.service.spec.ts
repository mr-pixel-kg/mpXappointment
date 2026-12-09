import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Brackets } from 'typeorm';

import { CalendarRole } from '../../common/enums/calendar-role.enum';
import { OrganizationRole } from '../../common/enums/organization-role.enum';
import {
  createMockCalendar,
  createMockCalendarForm,
  createMockForm,
  createMockGroupBookingLink,
  createMockGroupBookingLinkParticipant,
  createMockOrganization,
  createMockUser,
  TIMED_FORM_SCHEMA,
} from '../../test/factories';
import { EventTypes } from '../audit/constants/audit.constants';
import { GroupBookingLinkParticipant } from './entities/group-booking-link-participant.entity';
import { GroupBookingTitleMode } from './enums/group-booking-title-mode.enum';
import { GroupBookingLinksService } from './group-booking-links.service';

type QueryBuilderMock = Record<string, jest.Mock>;

function createQueryBuilderMock(): QueryBuilderMock {
  const qb: QueryBuilderMock = {};
  for (const method of [
    'innerJoinAndSelect',
    'leftJoinAndSelect',
    'where',
    'andWhere',
    'orderBy',
    'addOrderBy',
  ]) {
    qb[method] = jest.fn().mockReturnValue(qb);
  }
  qb.getOne = jest.fn().mockResolvedValue(null);
  qb.getMany = jest.fn().mockResolvedValue([]);
  return qb;
}

describe('GroupBookingLinksService', () => {
  const organization = createMockOrganization({ id: 'org-1' });
  const otherOrganization = createMockOrganization({ id: 'org-2' });
  const user = createMockUser({ id: 'user-1' });
  const otherUser = createMockUser({ id: 'user-2' });

  let qb: QueryBuilderMock;
  let linkRepository: Record<string, jest.Mock>;
  let calendarFormRepository: Record<string, jest.Mock>;
  let calendarRepository: Record<string, jest.Mock>;
  let calendarMemberRepository: Record<string, jest.Mock>;
  let membershipRepository: Record<string, jest.Mock>;
  let manager: Record<string, jest.Mock>;
  let auditService: { log: jest.Mock };
  let service: GroupBookingLinksService;

  const hostCalendar = createMockCalendar({ id: 'cal-host', organization });
  const participantA = createMockCalendar({ id: 'cal-a', organization });
  const participantB = createMockCalendar({ id: 'cal-b', organization });

  function hostForm(overrides: Parameters<typeof createMockCalendarForm>[0] = {}) {
    return createMockCalendarForm({
      id: 'cf-host',
      calendar: hostCalendar,
      form: createMockForm({ schema: TIMED_FORM_SCHEMA }),
      ...overrides,
    });
  }

  function asMember(role: OrganizationRole | null) {
    membershipRepository.findOne.mockResolvedValue(role ? { role } : null);
  }

  beforeEach(() => {
    qb = createQueryBuilderMock();
    linkRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(qb),
      findOne: jest.fn().mockResolvedValue(null),
      softDelete: jest.fn().mockResolvedValue(undefined),
    };
    calendarFormRepository = { findOne: jest.fn().mockResolvedValue(hostForm()) };
    calendarRepository = { find: jest.fn().mockResolvedValue([participantA, participantB]) };
    calendarMemberRepository = {
      findOne: jest.fn().mockResolvedValue({ role: CalendarRole.OWNER }),
    };
    membershipRepository = { findOne: jest.fn() };
    asMember(OrganizationRole.MEMBER);
    manager = {
      create: jest.fn((_entity: unknown, data: Record<string, unknown>) => data),
      save: jest.fn((_entity: unknown, data: unknown) =>
        Array.isArray(data) ? data : { id: 'new-link', ...(data as object) },
      ),
      delete: jest.fn().mockResolvedValue(undefined),
      update: jest.fn().mockResolvedValue(undefined),
    };
    auditService = { log: jest.fn() };

    service = new GroupBookingLinksService(
      linkRepository as never,
      calendarFormRepository as never,
      calendarRepository as never,
      calendarMemberRepository as never,
      membershipRepository as never,
      { transaction: jest.fn((cb: (m: unknown) => unknown) => cb(manager)) } as never,
      auditService as never,
    );
  });

  describe('create', () => {
    const dto = {
      hostCalendarFormId: 'cf-host',
      participantCalendarIds: ['cal-a', 'cal-b'],
    };

    beforeEach(() => {
      qb.getOne.mockResolvedValue(
        createMockGroupBookingLink({
          id: 'new-link',
          organization,
          hostCalendarForm: hostForm(),
          createdBy: user,
          participants: [
            createMockGroupBookingLinkParticipant(participantA, 0),
            createMockGroupBookingLinkParticipant(participantB, 1),
          ],
        }),
      );
    });

    it('creates the link with ordered participants and logs an audit entry', async () => {
      const result = await service.create('org-1', dto, 'user-1');

      const savedLink = manager.save.mock.calls[0][1] as Record<string, unknown>;
      expect(savedLink).toMatchObject({
        organization: { id: 'org-1' },
        hostCalendarForm: { id: 'cf-host' },
        titleMode: GroupBookingTitleMode.AUTO,
        customTitle: null,
        showAvatars: true,
        createdBy: { id: 'user-1' },
      });
      expect(typeof savedLink.token).toBe('string');

      expect(manager.delete).toHaveBeenCalledWith(GroupBookingLinkParticipant, {
        link: { id: 'new-link' },
      });
      expect(manager.save.mock.calls[1][1]).toEqual([
        { link: { id: 'new-link' }, calendar: { id: 'cal-a' }, position: 0 },
        { link: { id: 'new-link' }, calendar: { id: 'cal-b' }, position: 1 },
      ]);
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({
          eventType: EventTypes.GROUP_BOOKING_LINK.CREATED,
          resourceId: 'new-link',
          actorId: 'user-1',
        }),
      );
      expect(result.canManage).toBe(true);
      expect(result.participants.map((p) => p.id)).toEqual(['cal-a', 'cal-b']);
      expect(result.hostCalendarForm.calendar.id).toBe('cal-host');
    });

    it('rejects a host form from another organization', async () => {
      calendarFormRepository.findOne.mockResolvedValue(
        hostForm({ calendar: createMockCalendar({ organization: otherOrganization }) }),
      );

      await expect(service.create('org-1', dto, 'user-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('rejects inactive host forms', async () => {
      calendarFormRepository.findOne.mockResolvedValue(hostForm({ isActive: false }));

      await expect(service.create('org-1', dto, 'user-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects forms with a date range selection', async () => {
      calendarFormRepository.findOne.mockResolvedValue(
        hostForm({
          form: createMockForm({
            schema: {
              steps: [
                { id: 'r', type: 'template', templateType: 'DateRangeSelect', title: 'Range' },
              ],
            },
          }),
        }),
      );

      await expect(service.create('org-1', dto, 'user-1')).rejects.toThrow(
        'Group booking links require a form with a date and time selection',
      );
    });

    it('requires owner or editor access to the host calendar', async () => {
      calendarMemberRepository.findOne.mockResolvedValue({ role: CalendarRole.VIEWER });

      await expect(service.create('org-1', dto, 'user-1')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('lets organization admins use any host calendar', async () => {
      asMember(OrganizationRole.ADMIN);
      calendarMemberRepository.findOne.mockResolvedValue(null);

      await expect(service.create('org-1', dto, 'user-1')).resolves.toBeDefined();
      expect(calendarMemberRepository.findOne).not.toHaveBeenCalled();
    });

    it('rejects the host calendar as a participant', async () => {
      await expect(
        service.create('org-1', { ...dto, participantCalendarIds: ['cal-host'] }, 'user-1'),
      ).rejects.toThrow('The host calendar cannot also be a participant');
    });

    it('rejects participant calendars outside the organization', async () => {
      calendarRepository.find.mockResolvedValue([participantA]);

      await expect(service.create('org-1', dto, 'user-1')).rejects.toThrow(
        'One or more participant calendars were not found',
      );
    });

    it('rejects inactive participant calendars', async () => {
      calendarRepository.find.mockResolvedValue([
        participantA,
        createMockCalendar({ id: 'cal-b', organization, isActive: false }),
      ]);

      await expect(service.create('org-1', dto, 'user-1')).rejects.toThrow(
        'All participant calendars must be active',
      );
    });

    it('requires a custom title in custom title mode', async () => {
      await expect(
        service.create('org-1', { ...dto, titleMode: GroupBookingTitleMode.CUSTOM }, 'user-1'),
      ).rejects.toThrow('A custom title is required when the title mode is custom');
    });
  });

  describe('findAll', () => {
    it('limits regular members to links they created or share a calendar with', async () => {
      const own = createMockGroupBookingLink({ organization, createdBy: user });
      const shared = createMockGroupBookingLink({ organization, createdBy: otherUser });
      qb.getMany.mockResolvedValue([own, shared]);

      const result = await service.findAll('org-1', 'user-1');

      expect(qb.andWhere).toHaveBeenCalledWith(expect.any(Brackets));
      expect(result.map((link) => link.canManage)).toEqual([true, false]);
    });

    it('shows every link to organization owners and lets them manage it', async () => {
      asMember(OrganizationRole.OWNER);
      qb.getMany.mockResolvedValue([
        createMockGroupBookingLink({ organization, createdBy: otherUser }),
      ]);

      const result = await service.findAll('org-1', 'user-1');

      expect(qb.andWhere).not.toHaveBeenCalledWith(expect.any(Brackets));
      expect(result[0].canManage).toBe(true);
    });
  });

  describe('findOne', () => {
    it('returns 404 when the link is not visible', async () => {
      await expect(service.findOne('org-1', 'missing', 'user-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('forbids members who did not create the link', async () => {
      qb.getOne.mockResolvedValue(
        createMockGroupBookingLink({ organization, createdBy: otherUser }),
      );

      await expect(
        service.update('org-1', 'link', { showAvatars: false }, 'user-1'),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(manager.update).not.toHaveBeenCalled();
    });

    it('updates display options without touching participants', async () => {
      const link = createMockGroupBookingLink({
        id: 'link',
        organization,
        hostCalendarForm: hostForm(),
        createdBy: user,
        customTitle: 'Old',
      });
      qb.getOne.mockResolvedValue(link);

      await service.update(
        'org-1',
        'link',
        { titleMode: GroupBookingTitleMode.CUSTOM, customTitle: 'Team intro', showAvatars: false },
        'user-1',
      );

      expect(manager.update).toHaveBeenCalledWith(
        expect.anything(),
        'link',
        expect.objectContaining({
          titleMode: GroupBookingTitleMode.CUSTOM,
          customTitle: 'Team intro',
          showAvatars: false,
        }),
      );
      expect(manager.delete).not.toHaveBeenCalled();
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: EventTypes.GROUP_BOOKING_LINK.UPDATED }),
      );
    });

    it('replaces participants when new ones are given', async () => {
      qb.getOne.mockResolvedValue(
        createMockGroupBookingLink({
          id: 'link',
          organization,
          hostCalendarForm: hostForm(),
          createdBy: user,
        }),
      );
      calendarRepository.find.mockResolvedValue([participantB]);

      await service.update('org-1', 'link', { participantCalendarIds: ['cal-b'] }, 'user-1');

      expect(manager.delete).toHaveBeenCalledWith(GroupBookingLinkParticipant, {
        link: { id: 'link' },
      });
      expect(manager.save).toHaveBeenCalledWith(GroupBookingLinkParticipant, [
        { link: { id: 'link' }, calendar: { id: 'cal-b' }, position: 0 },
      ]);
    });
  });

  describe('remove', () => {
    it('soft deletes the link for its creator', async () => {
      qb.getOne.mockResolvedValue(
        createMockGroupBookingLink({ id: 'link', organization, createdBy: user }),
      );

      await service.remove('org-1', 'link', 'user-1');

      expect(linkRepository.softDelete).toHaveBeenCalledWith('link');
      expect(auditService.log).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: EventTypes.GROUP_BOOKING_LINK.DELETED }),
      );
    });

    it('forbids participants who did not create the link', async () => {
      qb.getOne.mockResolvedValue(
        createMockGroupBookingLink({ id: 'link', organization, createdBy: otherUser }),
      );

      await expect(service.remove('org-1', 'link', 'user-1')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(linkRepository.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('findActiveByToken', () => {
    function activeLink() {
      return createMockGroupBookingLink({
        id: 'link',
        organization,
        token: 'abc',
        hostCalendarForm: hostForm(),
        participants: [
          createMockGroupBookingLinkParticipant(participantB, 1),
          createMockGroupBookingLinkParticipant(participantA, 0),
        ],
      });
    }

    it('returns the link with participants in position order', async () => {
      qb.getOne.mockResolvedValue(activeLink());

      const link = await service.findActiveByToken('abc');

      expect(qb.where).toHaveBeenCalledWith('link.token = :token', { token: 'abc' });
      expect(link.participants.map((p) => p.calendar.id)).toEqual(['cal-a', 'cal-b']);
    });

    it.each([
      ['the link does not exist', () => null],
      [
        'the host form is inactive',
        () => ({ ...activeLink(), hostCalendarForm: hostForm({ isActive: false }) }),
      ],
      [
        'the host calendar is inactive',
        () => ({
          ...activeLink(),
          hostCalendarForm: hostForm({
            calendar: createMockCalendar({ organization, isActive: false }),
          }),
        }),
      ],
      ['there are no participants', () => ({ ...activeLink(), participants: [] })],
      [
        'a participant calendar is inactive',
        () => ({
          ...activeLink(),
          participants: [
            createMockGroupBookingLinkParticipant(
              createMockCalendar({ organization, isActive: false }),
              0,
            ),
          ],
        }),
      ],
    ])('throws not found when %s', async (_case, build) => {
      qb.getOne.mockResolvedValue(build());

      await expect(service.findActiveByToken('abc')).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('toPublicResponse', () => {
    it('lists the host first and only exposes display data for members', () => {
      const link = createMockGroupBookingLink({
        organization,
        token: 'abc',
        titleMode: GroupBookingTitleMode.CUSTOM,
        customTitle: 'Strategy call',
        hostCalendarForm: hostForm(),
        participants: [
          createMockGroupBookingLinkParticipant(participantB, 1),
          createMockGroupBookingLinkParticipant(participantA, 0),
        ],
      });

      const response = service.toPublicResponse(link);

      expect(response.token).toBe('abc');
      expect(response.id).toBe('cf-host');
      expect(response.group).toEqual({
        titleMode: GroupBookingTitleMode.CUSTOM,
        customTitle: 'Strategy call',
        description: null,
        showAvatars: true,
        members: [
          {
            name: hostCalendar.name,
            avatarUrl: null,
            color: hostCalendar.color ?? null,
            isHost: true,
          },
          {
            name: participantA.name,
            avatarUrl: null,
            color: participantA.color ?? null,
            isHost: false,
          },
          {
            name: participantB.name,
            avatarUrl: null,
            color: participantB.color ?? null,
            isHost: false,
          },
        ],
      });
      expect(JSON.stringify(response.group)).not.toContain('cal-a');
    });
  });
});
