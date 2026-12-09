import type { Session } from '../../modules/sessions/entities/session.entity';
import type { User } from '../../modules/users/entities/user.entity';

let sessionIdCounter = 0;

export const resetSessionFactory = () => {
  sessionIdCounter = 0;
};

export const createMockSession = (
  overrides: Partial<Session> & { userId?: string } = {},
): Session => {
  const id = overrides.id ?? `session-${++sessionIdCounter}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const userId = overrides.userId ?? overrides.user?.id ?? 'user-1';

  return {
    id,
    user: overrides.user ?? ({ id: userId } as User),
    hash: overrides.hash ?? 'test-session-hash-64-chars-0123456789abcdef0123456789abcdef01',
    isValid: overrides.isValid ?? true,
    expiresAt: overrides.expiresAt ?? expiresAt,
    ipAddress: overrides.ipAddress ?? '127.0.0.1',
    userAgent: overrides.userAgent ?? 'Test User Agent',
    device: overrides.device ?? 'Desktop',
    browser: overrides.browser ?? 'Chrome',
    os: overrides.os ?? 'macOS',
    impersonatorSessionId: overrides.impersonatorSessionId ?? null,
    impersonatorSession: overrides.impersonatorSession ?? null,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  };
};

export const createExpiredSession = (overrides: Partial<Session> = {}): Session => {
  const pastDate = new Date();
  pastDate.setHours(pastDate.getHours() - 1);

  return createMockSession({
    expiresAt: pastDate,
    ...overrides,
  });
};

export const createInvalidatedSession = (overrides: Partial<Session> = {}): Session => {
  return createMockSession({
    isValid: false,
    ...overrides,
  });
};
