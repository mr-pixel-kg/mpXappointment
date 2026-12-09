import { ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';

import { createAdminUser, createMockUser, resetUserFactory } from '../../../test/factories';
import { UsersService } from '../../users/users.service';
import { Role } from '../enums/role.enum';
import { RbacGuard } from './rbac.guard';
import { RbacService } from '../rbac.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import {
  createMockRepository,
  createMockQueryBuilder,
  type MockRepository,
} from '../../../test/mocks';
import { Membership } from '../../memberships/entities/membership.entity';
import { CalendarMember } from '../../calendars/entities/calendar-member.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { Form } from '../../forms/entities/form.entity';
import { FormMember } from '../../forms/entities/form-member.entity';
import { CalendarVisibility } from '../../../common/enums/calendar-visibility.enum';
import { FormVisibility } from '../../../common/enums/form-visibility.enum';

describe('RbacGuard', () => {
  let guard: RbacGuard;
  let mockReflector: jest.Mocked<Reflector>;
  let mockRbacService: jest.Mocked<RbacService>;
  let mockUsersService: jest.Mocked<UsersService>;
  let organizationsRepository: MockRepository<Organization>;
  let membershipsRepository: MockRepository<Membership>;
  let calendarMemberRepository: MockRepository<CalendarMember>;
  let calendarRepository: MockRepository<Calendar>;
  let formRepository: MockRepository<Form>;
  let formMemberRepository: MockRepository<FormMember>;

  beforeEach(async () => {
    resetUserFactory();

    mockReflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;

    mockRbacService = {
      hasAnyPermission: jest.fn(),
    } as unknown as jest.Mocked<RbacService>;

    mockUsersService = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    organizationsRepository = createMockRepository<Organization>();
    membershipsRepository = createMockRepository<Membership>();
    calendarMemberRepository = createMockRepository<CalendarMember>();
    calendarRepository = createMockRepository<Calendar>();
    formRepository = createMockRepository<Form>();
    formMemberRepository = createMockRepository<FormMember>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RbacGuard,
        { provide: Reflector, useValue: mockReflector },
        { provide: RbacService, useValue: mockRbacService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: getRepositoryToken(Organization), useValue: organizationsRepository },
        { provide: getRepositoryToken(Membership), useValue: membershipsRepository },
        { provide: getRepositoryToken(Calendar), useValue: calendarRepository },
        { provide: getRepositoryToken(CalendarMember), useValue: calendarMemberRepository },
        { provide: getRepositoryToken(Form), useValue: formRepository },
        { provide: getRepositoryToken(FormMember), useValue: formMemberRepository },
      ],
    }).compile();

    guard = module.get<RbacGuard>(RbacGuard);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const createMockContext = (user?: { userId: string; sessionId: string }): ExecutionContext => {
    const mockRequest = { user };
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(mockRequest),
      }),
    } as unknown as ExecutionContext;
  };

  const createMockContextWithParams = (
    user: { userId: string; sessionId: string },
    params: Record<string, string | string[]>,
  ) => {
    const mockRequest: {
      user: typeof user;
      params: typeof params;
      roles?: string[];
      formAccessRole?: string;
      calendarAccessRole?: string;
    } = { user, params };
    return {
      context: {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue(mockRequest),
        }),
      } as unknown as ExecutionContext,
      request: mockRequest,
    };
  };

  describe('canActivate', () => {
    it('should return true when no permissions are required', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(undefined);
      const context = createMockContext();

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockUsersService.findById).not.toHaveBeenCalled();
    });

    it('should return true when permissions array is empty', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([]);
      const context = createMockContext();

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException when user is not authenticated', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const context = createMockContext();

      await expect(guard.canActivate(context)).rejects.toThrow(
        new ForbiddenException('Authentication required'),
      );
    });

    it('should throw ForbiddenException when user object has no userId', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const context = createMockContext({ userId: '', sessionId: 'session-1' });

      await expect(guard.canActivate(context)).rejects.toThrow(
        new ForbiddenException('Authentication required'),
      );
    });

    it('should return true when user has required permission', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const mockUser = createAdminUser();
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const context = createMockContext({
        userId: 'user-1',
        sessionId: 'session-1',
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockRbacService.hasAnyPermission).toHaveBeenCalledWith(
        ['global:admin'],
        ['global:platform.manage'],
      );
    });

    it('should throw ForbiddenException when user lacks permission', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(false);

      const context = createMockContext({
        userId: 'user-1',
        sessionId: 'session-1',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('should include permission names in error message', async () => {
      mockReflector.getAllAndOverride.mockReturnValue([
        'global:platform.manage',
        'global:users.view',
      ]);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(false);

      const context = createMockContext({
        userId: 'user-1',
        sessionId: 'session-1',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        /global:platform.manage or global:users.view/,
      );
    });

    it('should use default USER role when user has no role', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const mockUser = createMockUser({ role: undefined as never });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(false);

      const context = createMockContext({
        userId: 'user-1',
        sessionId: 'session-1',
      });

      await guard.canActivate(context).catch(() => undefined);

      expect(mockRbacService.hasAnyPermission).toHaveBeenCalledWith(
        ['global:user'],
        expect.any(Array),
      );
    });

    it('should attach roles to request object', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:platform.manage']);
      const mockUser = createAdminUser();
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockRequest: { user?: object; roles?: string[] } = {
        user: { userId: 'user-1', sessionId: 'session-1' },
      };
      const context = {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue(mockRequest),
        }),
      } as unknown as ExecutionContext;

      await guard.canActivate(context);

      expect(mockRequest.roles).toEqual(['global:admin']);
    });
  });

  describe('Calendar context', () => {
    it('should load calendar and assign calendar member role', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['calendar:appointments.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockCalendar = {
        id: 'calendar-1',
        visibility: CalendarVisibility.PRIVATE,
        organization: { id: 'org-1' },
      };
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
      mockQueryBuilder.getOne!.mockResolvedValue({ role: 'editor' });
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { calendarId: 'calendar-1' },
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(calendarRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'calendar-1' },
          relations: ['organization', 'tags', 'tags.tag'],
        }),
      );
      expect(request.roles).toContain('calendar:editor');
    });

    it('should throw NotFoundException when calendar not found', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['calendar:appointments.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);

      calendarRepository.findOne!.mockResolvedValue(null);

      const { context } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { calendarId: 'calendar-1' },
      );

      await expect(guard.canActivate(context)).rejects.toThrow(NotFoundException);
      await expect(guard.canActivate(context)).rejects.toThrow('Calendar not found');
    });

    it('should fallback to org membership for ORGANIZATION visibility calendar', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['calendar:appointments.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockCalendar = {
        id: 'calendar-1',
        visibility: CalendarVisibility.ORGANIZATION,
        organization: { id: 'org-1' },
      };
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const mockMembership = { id: 'membership-1', role: 'member' };
      membershipsRepository.findOne!.mockResolvedValue(mockMembership);

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { calendarId: 'calendar-1' },
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(membershipsRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            user: { id: 'user-1' },
            organization: { id: 'org-1' },
          },
        }),
      );
      expect(request.roles).toContain('calendar:viewer');
    });

    it('should throw ForbiddenException for PRIVATE calendar non-member', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['calendar:appointments.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);

      const mockCalendar = {
        id: 'calendar-1',
        visibility: CalendarVisibility.PRIVATE,
        organization: { id: 'org-1' },
      };
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const { context } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { calendarId: 'calendar-1' },
      );

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
      await expect(guard.canActivate(context)).rejects.toThrow(
        'You do not have access to this calendar',
      );
    });

    it('should handle array calendarId param', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['calendar:appointments.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockCalendar = {
        id: 'calendar-first',
        visibility: CalendarVisibility.PRIVATE,
        organization: { id: 'org-1' },
      };
      calendarRepository.findOne!.mockResolvedValue(mockCalendar);

      const mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
      mockQueryBuilder.getOne!.mockResolvedValue({ role: 'viewer' });
      calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const { context } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { calendarId: ['calendar-first', 'calendar-second'] },
      );

      await guard.canActivate(context);

      expect(calendarRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'calendar-first' },
        }),
      );
    });

    it.each(['owner', 'admin'])(
      'should grant calendar:editor to org %s on a PRIVATE calendar without membership',
      async (orgRole) => {
        mockReflector.getAllAndOverride.mockReturnValue(['calendar:calendar.update']);
        mockUsersService.findById.mockResolvedValue(createMockUser({ role: Role.USER }));
        mockRbacService.hasAnyPermission.mockReturnValue(true);
        calendarRepository.findOne!.mockResolvedValue({
          id: 'calendar-1',
          visibility: CalendarVisibility.PRIVATE,
          organization: { id: 'org-1' },
        });
        const mockQueryBuilder = createMockQueryBuilder<CalendarMember>();
        mockQueryBuilder.getOne!.mockResolvedValue(null);
        calendarMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);
        membershipsRepository.findOne!.mockResolvedValue({ id: 'membership-1', role: orgRole });

        const { context, request } = createMockContextWithParams(
          { userId: 'user-1', sessionId: 'session-1' },
          { calendarId: 'calendar-1' },
        );

        await expect(guard.canActivate(context)).resolves.toBe(true);
        expect(request.roles).toEqual(['calendar:editor']);
        expect(request.calendarAccessRole).toBe('editor');
      },
    );
  });

  describe('Form context', () => {
    it('should load form and assign form member role', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['form:submissions.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockForm = {
        id: 'form-1',
        visibility: FormVisibility.PRIVATE,
        organization: { id: 'org-1' },
      };
      formRepository.findOne!.mockResolvedValue(mockForm);

      const mockQueryBuilder = createMockQueryBuilder<FormMember>();
      mockQueryBuilder.getOne!.mockResolvedValue({ role: 'editor' });
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { formId: 'form-1' },
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(formRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'form-1' },
          relations: ['organization', 'tags', 'tags.tag'],
        }),
      );
      expect(request.roles).toContain('form:editor');
    });

    it('should fallback to org membership for ORGANIZATION visibility form', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['form:submissions.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockForm = {
        id: 'form-1',
        visibility: FormVisibility.ORGANIZATION,
        organization: { id: 'org-1' },
      };
      formRepository.findOne!.mockResolvedValue(mockForm);

      const mockQueryBuilder = createMockQueryBuilder<FormMember>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const mockMembership = { id: 'membership-1', role: 'member' };
      membershipsRepository.findOne!.mockResolvedValue(mockMembership);

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { formId: 'form-1' },
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(membershipsRepository.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            user: { id: 'user-1' },
            organization: { id: 'org-1' },
          },
        }),
      );
      expect(request.roles).toContain('form:viewer');
    });

    it('should throw ForbiddenException for PRIVATE form non-member', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['form:submissions.view']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);

      const mockForm = {
        id: 'form-1',
        visibility: FormVisibility.PRIVATE,
        organization: { id: 'org-1' },
      };
      formRepository.findOne!.mockResolvedValue(mockForm);

      const mockQueryBuilder = createMockQueryBuilder<FormMember>();
      mockQueryBuilder.getOne!.mockResolvedValue(null);
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);

      const { context } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { formId: 'form-1' },
      );

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
      await expect(guard.canActivate(context)).rejects.toThrow(
        'You do not have access to this form',
      );
    });

    it.each(['owner', 'admin'])(
      'should grant form:editor to org %s on a PRIVATE form without membership',
      async (orgRole) => {
        mockReflector.getAllAndOverride.mockReturnValue(['form:form.update']);
        mockUsersService.findById.mockResolvedValue(createMockUser({ role: Role.USER }));
        mockRbacService.hasAnyPermission.mockReturnValue(true);
        formRepository.findOne!.mockResolvedValue({
          id: 'form-1',
          visibility: FormVisibility.PRIVATE,
          organization: { id: 'org-1' },
        });
        const mockQueryBuilder = createMockQueryBuilder<FormMember>();
        mockQueryBuilder.getOne!.mockResolvedValue(null);
        formMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);
        membershipsRepository.findOne!.mockResolvedValue({ id: 'membership-1', role: orgRole });

        const { context, request } = createMockContextWithParams(
          { userId: 'user-1', sessionId: 'session-1' },
          { formId: 'form-1' },
        );

        await expect(guard.canActivate(context)).resolves.toBe(true);
        expect(request.roles).toEqual(['form:editor']);
        expect(request.formAccessRole).toBe('editor');
      },
    );

    it('should keep form:owner for an org member who owns the form', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['form:form.update']);
      mockUsersService.findById.mockResolvedValue(createMockUser({ role: Role.USER }));
      mockRbacService.hasAnyPermission.mockReturnValue(true);
      formRepository.findOne!.mockResolvedValue({
        id: 'form-1',
        visibility: FormVisibility.PRIVATE,
        organization: { id: 'org-1' },
      });
      const mockQueryBuilder = createMockQueryBuilder<FormMember>();
      mockQueryBuilder.getOne!.mockResolvedValue({ role: 'owner' });
      formMemberRepository.createQueryBuilder!.mockReturnValue(mockQueryBuilder);
      membershipsRepository.findOne!.mockResolvedValue({ id: 'membership-1', role: 'member' });

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { formId: 'form-1' },
      );

      await expect(guard.canActivate(context)).resolves.toBe(true);
      expect(request.roles).toEqual(['form:owner']);
    });
  });

  describe('Organization context', () => {
    it('should assign global:admin role for admin users', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['organization:members.view']);
      const mockUser = createAdminUser();
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);

      const mockOrganization = { id: 'org-1', name: 'Test Org' };
      organizationsRepository.findOne!.mockResolvedValue(mockOrganization);

      const mockMembership = { id: 'membership-1', role: 'owner' };
      membershipsRepository.findOne!.mockResolvedValue(mockMembership);

      const { context, request } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { organizationId: 'org-1' },
      );

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(request.roles).toContain('global:admin');
    });

    it('should throw ForbiddenException when permission check fails', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['organization:members.manage']);
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(false);

      const mockOrganization = { id: 'org-1', name: 'Test Org' };
      organizationsRepository.findOne!.mockResolvedValue(mockOrganization);

      const mockMembership = { id: 'membership-1', role: 'member' };
      membershipsRepository.findOne!.mockResolvedValue(mockMembership);

      const { context } = createMockContextWithParams(
        { userId: 'user-1', sessionId: 'session-1' },
        { organizationId: 'org-1' },
      );

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
      await expect(guard.canActivate(context)).rejects.toThrow(/Insufficient permissions/);
    });
  });

  describe('API key context', () => {
    const createApiKeyContext = (
      apiKeyScopes: string[],
      apiKeyOrganizationId: string,
      params: Record<string, string | string[]>,
    ) => {
      const mockRequest = {
        user: { userId: 'user-1', sessionId: null, apiKeyScopes, apiKeyOrganizationId },
        params,
        roles: undefined as string[] | undefined,
      };
      return {
        context: {
          getHandler: jest.fn(),
          getClass: jest.fn(),
          switchToHttp: jest.fn().mockReturnValue({
            getRequest: jest.fn().mockReturnValue(mockRequest),
          }),
        } as unknown as ExecutionContext,
        request: mockRequest,
      };
    };

    const setupOrgMembership = () => {
      const mockUser = createMockUser({ role: Role.USER });
      mockUsersService.findById.mockResolvedValue(mockUser);
      mockRbacService.hasAnyPermission.mockReturnValue(true);
      organizationsRepository.findOne!.mockResolvedValue({ id: 'org-1', name: 'Test Org' });
      membershipsRepository.findOne!.mockResolvedValue({ id: 'membership-1', role: 'admin' });
    };

    it('allows a request whose required permission is within the key scopes', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['organization:org.read']);
      setupOrgMembership();

      const { context } = createApiKeyContext(['organization:org.read'], 'org-1', {
        organizationId: 'org-1',
      });

      await expect(guard.canActivate(context)).resolves.toBe(true);
    });

    it('rejects a request whose required permission is outside the key scopes', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['organization:org.update']);
      setupOrgMembership();

      const { context } = createApiKeyContext(['organization:org.read'], 'org-1', {
        organizationId: 'org-1',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        'API key scope does not permit this action',
      );
    });

    it('rejects a key used against a different organization', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['organization:org.read']);
      setupOrgMembership();

      const { context } = createApiKeyContext(['organization:org.read'], 'org-other', {
        organizationId: 'org-1',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        'API key is not authorized for this organization',
      );
    });

    it('rejects an API key on a route with no required permissions (default-deny)', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(undefined);

      const { context } = createApiKeyContext(['organization:org.read'], 'org-1', {});

      await expect(guard.canActivate(context)).rejects.toThrow(
        'API keys are not permitted to access this resource',
      );
      expect(mockUsersService.findById).not.toHaveBeenCalled();
    });

    it('rejects an API key on a global-scoped permission', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(['global:users.read']);
      setupOrgMembership();

      const { context } = createApiKeyContext(['global:users.read'], 'org-1', {});

      await expect(guard.canActivate(context)).rejects.toThrow(
        'API keys are not permitted to perform global actions',
      );
    });

    it('does not affect a JWT request on a route with no required permissions', async () => {
      mockReflector.getAllAndOverride.mockReturnValue(undefined);

      const mockRequest = { user: { userId: 'user-1', sessionId: 'session-1' } };
      const context = {
        getHandler: jest.fn(),
        getClass: jest.fn(),
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue(mockRequest),
        }),
      } as unknown as ExecutionContext;

      await expect(guard.canActivate(context)).resolves.toBe(true);
    });
  });
});
