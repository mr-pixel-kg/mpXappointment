import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';

import { createAdminUser, createMockUser, resetUserFactory } from '../../../test/factories';
import { UsersService } from '../../users/users.service';
import { Role } from '../enums/role.enum';
import { RbacGuard } from './rbac.guard';
import { RbacService } from '../rbac.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Organization } from '../../organizations/entities/organization.entity';
import { createMockRepository, type MockRepository } from '../../../test/mocks';
import { Membership } from '../../memberships/entities/membership.entity';
import { CalendarMember } from '../../calendars/entities/calendar-member.entity';
import { Calendar } from '../../calendars/entities/calendar.entity';
import { Form } from '../../forms/entities/form.entity';
import { FormMember } from '../../forms/entities/form-member.entity';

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
});
