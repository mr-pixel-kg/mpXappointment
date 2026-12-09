export interface MockClsContext {
  correlationId?: string;
  requestId?: string;
  userId?: string;
  impersonatorId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export const createMockClsService = (initialContext: MockClsContext = {}) => {
  const store: MockClsContext = {
    correlationId: 'test-correlation-id',
    requestId: 'test-request-id',
    ipAddress: '127.0.0.1',
    userAgent: 'jest-test-agent',
    userId: undefined,
    ...initialContext,
  };

  return {
    get: jest.fn(<K extends keyof MockClsContext>(key: K) => store[key]),
    set: jest.fn(<K extends keyof MockClsContext>(key: K, value: MockClsContext[K]) => {
      store[key] = value;
    }),
    getId: jest.fn(() => 'cls-id'),
    run: jest.fn((callback: () => unknown) => callback()),
    runWith: jest.fn((_store: MockClsContext, callback: () => unknown) => callback()),
    isActive: jest.fn(() => true),
  };
};
