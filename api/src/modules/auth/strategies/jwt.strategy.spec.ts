import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { ClsService } from 'nestjs-cls';

import { createMockClsService } from '../../../test/mocks/cls.mock';
import { createMockConfigService } from '../../../test/mocks/config.mock';
import {
  createExpiredSession,
  createMockSession,
  resetSessionFactory,
} from '../../../test/factories/session.factory';
import { SessionsService } from '../../sessions/sessions.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let mockSessionsService: jest.Mocked<SessionsService>;
  let mockClsService: ReturnType<typeof createMockClsService>;

  beforeEach(async () => {
    resetSessionFactory();

    mockSessionsService = {
      findValidSession: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    mockClsService = createMockClsService();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: ConfigService, useValue: createMockConfigService() },
        { provide: SessionsService, useValue: mockSessionsService },
        { provide: ClsService, useValue: mockClsService },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('validate', () => {
    it('should return ActiveUserData for valid session', async () => {
      const mockSession = createMockSession({
        expiresAt: new Date(Date.now() + 3600000),
      });
      mockSessionsService.findValidSession.mockResolvedValue(mockSession);

      const payload = { sub: 'user-1', sessionId: 'session-1' };
      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-1',
        sessionId: 'session-1',
      });
    });

    it('should set userId in ClsService context', async () => {
      const mockSession = createMockSession({
        expiresAt: new Date(Date.now() + 3600000),
      });
      mockSessionsService.findValidSession.mockResolvedValue(mockSession);

      const payload = { sub: 'user-123', sessionId: 'session-1' };
      await strategy.validate(payload);

      expect(mockClsService.set).toHaveBeenCalledWith('userId', 'user-123');
    });

    it('should throw UnauthorizedException when sessionId is missing', async () => {
      const payload = { sub: 'user-1', sessionId: '' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Invalid token payload'),
      );
    });

    it('should throw UnauthorizedException when sub is missing', async () => {
      const payload = { sub: '', sessionId: 'session-1' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Invalid token payload'),
      );
    });

    it('should throw UnauthorizedException when session not found', async () => {
      mockSessionsService.findValidSession.mockResolvedValue(null);

      const payload = { sub: 'user-1', sessionId: 'invalid-session' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Session invalid or expired'),
      );
    });

    it('should throw UnauthorizedException when session is expired', async () => {
      const expiredSession = createExpiredSession();
      mockSessionsService.findValidSession.mockResolvedValue(expiredSession);

      const payload = { sub: 'user-1', sessionId: 'session-1' };

      await expect(strategy.validate(payload)).rejects.toThrow(
        new UnauthorizedException('Session expired'),
      );
    });

    it('should call findValidSession with correct sessionId', async () => {
      const mockSession = createMockSession({
        expiresAt: new Date(Date.now() + 3600000),
      });
      mockSessionsService.findValidSession.mockResolvedValue(mockSession);

      const payload = { sub: 'user-1', sessionId: 'specific-session-id' };
      await strategy.validate(payload);

      expect(mockSessionsService.findValidSession).toHaveBeenCalledWith('specific-session-id');
    });
  });
});
