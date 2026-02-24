import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';

import { AuditService } from './audit.service';
import { AuditInterceptor } from './audit.interceptor';
import { ActorType, AUDIT_METADATA_KEY, AuditStatus } from './constants/audit.constants';

describe('AuditInterceptor', () => {
  let interceptor: AuditInterceptor;
  let mockReflector: jest.Mocked<Reflector>;
  let mockAuditService: jest.Mocked<AuditService>;

  beforeEach(async () => {
    mockReflector = {
      get: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;

    mockAuditService = {
      log: jest.fn(),
    } as unknown as jest.Mocked<AuditService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditInterceptor,
        { provide: Reflector, useValue: mockReflector },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    interceptor = module.get<AuditInterceptor>(AuditInterceptor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const createMockContext = (params: Record<string, string> = {}): ExecutionContext => {
    const mockRequest = {
      method: 'POST',
      path: '/users',
      params,
    };

    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue(mockRequest),
      }),
    } as unknown as ExecutionContext;
  };

  const createMockCallHandler = (response: unknown): CallHandler => ({
    handle: jest.fn().mockReturnValue(of(response)),
  });

  describe('intercept', () => {
    it('should pass through when no audit config', (done) => {
      mockReflector.get.mockReturnValue(undefined);
      const context = createMockContext();
      const handler = createMockCallHandler({ id: 'new-id' });

      interceptor.intercept(context, handler).subscribe({
        next: (result) => {
          expect(result).toEqual({ id: 'new-id' });
          expect(mockAuditService.log).not.toHaveBeenCalled();
          done();
        },
      });
    });

    it('should log success audit on successful response', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext();
      const handler = createMockCallHandler({ id: 'new-user-id' });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              eventType: 'user.created',
              resourceType: 'user',
              resourceId: 'new-user-id',
              status: AuditStatus.SUCCESS,
              actorType: ActorType.USER,
            }),
          );
          done();
        },
      });
    });

    it('should extract resourceId from response', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext();
      const handler = createMockCallHandler({ id: 'response-id-123' });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              resourceId: 'response-id-123',
            }),
          );
          done();
        },
      });
    });

    it('should extract resourceId from params when not in response', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.updated',
        resourceType: 'user',
      });
      const context = createMockContext({ id: 'param-id-456' });
      const handler = createMockCallHandler({ message: 'success' });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              resourceId: 'param-id-456',
            }),
          );
          done();
        },
      });
    });

    it('should use "unknown" when resourceId not available', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.listed',
        resourceType: 'user',
      });
      const context = createMockContext();
      const handler = createMockCallHandler({ items: [] });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              resourceId: 'unknown',
            }),
          );
          done();
        },
      });
    });

    it('should include duration in audit log', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext();
      const handler = createMockCallHandler({ id: 'new-id' });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              durationMs: expect.any(Number),
            }),
          );
          done();
        },
      });
    });

    it('should include metadata with request info', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext({ id: '123' });
      const handler = createMockCallHandler({ id: 'new-id' });

      interceptor.intercept(context, handler).subscribe({
        next: () => {
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              metadata: expect.objectContaining({
                method: 'POST',
                path: '/users',
                params: { id: '123' },
              }),
            }),
          );
          done();
        },
      });
    });

    it('should log failure audit on error', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext({ id: 'user-1' });
      const error = new Error('Something went wrong');
      const handler: CallHandler = {
        handle: jest.fn().mockReturnValue(throwError(() => error)),
      };

      interceptor.intercept(context, handler).subscribe({
        error: (err) => {
          expect(err).toBe(error);
          expect(mockAuditService.log).toHaveBeenCalledWith(
            expect.objectContaining({
              eventType: 'user.created',
              status: AuditStatus.FAILURE,
              errorMessage: 'Something went wrong',
              resourceId: 'user-1',
            }),
          );
          done();
        },
      });
    });

    it('should propagate error after logging', (done) => {
      mockReflector.get.mockReturnValue({
        eventType: 'user.created',
        resourceType: 'user',
      });
      const context = createMockContext();
      const error = new Error('Test error');
      const handler: CallHandler = {
        handle: jest.fn().mockReturnValue(throwError(() => error)),
      };

      interceptor.intercept(context, handler).subscribe({
        error: (err) => {
          expect(err).toBe(error);
          expect(err.message).toBe('Test error');
          done();
        },
      });
    });

    it('should use reflector.get with correct metadata key', () => {
      mockReflector.get.mockReturnValue(undefined);
      const context = createMockContext();
      const handler = createMockCallHandler({});

      interceptor.intercept(context, handler);

      expect(mockReflector.get).toHaveBeenCalledWith(AUDIT_METADATA_KEY, context.getHandler());
    });
  });
});
