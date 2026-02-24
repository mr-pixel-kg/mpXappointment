import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { createMockConfigService } from '../../../test/mocks';
import { createMockSession, resetSessionFactory } from '../../../test/factories';
import { createMockUser, resetUserFactory } from '../../../test/factories';
import { SessionsService } from '../../sessions/sessions.service';
import { JwtRefreshStrategy } from './jwt-refresh.strategy';

describe('JwtRefreshStrategy', () => {
  let strategy: JwtRefreshStrategy;
  let mockSessionsService: jest.Mocked<SessionsService>;

  beforeEach(async () => {
    resetSessionFactory();
    resetUserFactory();

    mockSessionsService = {
      validateSessionHash: jest.fn(),
      findByIdWithUser: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtRefreshStrategy,
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: SessionsService, useValue: mockSessionsService },
      ],
    }).compile();

    strategy = module.get<JwtRefreshStrategy>(JwtRefreshStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validate', () => {
    it('should return ActiveUserData for valid refresh token', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ userId: mockUser.id, user: mockUser });
      mockSessionsService.validateSessionHash.mockResolvedValue(true);
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      const payload = { sessionId: 'session-1', hash: 'valid-hash' };
      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: mockSession.user.id,
        sessionId: 'session-1',
      });
    });

    it('should throw UnauthorizedException when sessionId is missing', async () => {
      const payload = { sessionId: '', hash: 'valid-hash' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Invalid refresh token payload'),
      );
    });

    it('should throw UnauthorizedException when hash is missing', async () => {
      const payload = { sessionId: 'session-1', hash: '' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Invalid refresh token payload'),
      );
    });

    it('should throw UnauthorizedException when session hash is invalid', async () => {
      mockSessionsService.validateSessionHash.mockResolvedValue(false);

      const payload = { sessionId: 'session-1', hash: 'invalid-hash' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Invalid or expired refresh token'),
      );
    });

    it('should throw UnauthorizedException when session not found', async () => {
      mockSessionsService.validateSessionHash.mockResolvedValue(true);
      mockSessionsService.findByIdWithUser.mockResolvedValue(null);

      const payload = { sessionId: 'session-1', hash: 'valid-hash' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Session not found'),
      );
    });

    it('should throw UnauthorizedException when session has no user', async () => {
      const mockSession = createMockSession({ userId: 'user-1' });
      (mockSession as unknown as { user: undefined }).user = undefined;
      mockSessionsService.validateSessionHash.mockResolvedValue(true);
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      const payload = { sessionId: 'session-1', hash: 'valid-hash' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Session not found'),
      );
    });

    it('should call validateSessionHash with correct parameters', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });
      mockSessionsService.validateSessionHash.mockResolvedValue(true);
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      const payload = { sessionId: 'specific-session', hash: 'specific-hash' };
      await strategy.validate(payload);

      expect(mockSessionsService.validateSessionHash).toHaveBeenCalledWith(
        'specific-session',
        'specific-hash',
      );
    });

    it('should call findByIdWithUser after successful hash validation', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });
      mockSessionsService.validateSessionHash.mockResolvedValue(true);
      mockSessionsService.findByIdWithUser.mockResolvedValue(mockSession);

      const payload = { sessionId: 'session-1', hash: 'valid-hash' };
      await strategy.validate(payload);

      expect(mockSessionsService.findByIdWithUser).toHaveBeenCalledWith('session-1');
    });

    it('should not call findByIdWithUser when hash validation fails', async () => {
      mockSessionsService.validateSessionHash.mockResolvedValue(false);

      const payload = { sessionId: 'session-1', hash: 'invalid-hash' };

      await expect(strategy.validate(payload)).rejects.toThrow();
      expect(mockSessionsService.findByIdWithUser).not.toHaveBeenCalled();
    });
  });
});
