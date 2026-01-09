import { Role } from '../../modules/rbac/enums/role.enum';
import type { User } from '../../modules/users/entities/user.entity';

let userIdCounter = 0;

export const resetUserFactory = () => {
  userIdCounter = 0;
};

export const createMockUser = (overrides: Partial<User> = {}): User => {
  const id = overrides.id ?? `user-${++userIdCounter}`;
  const now = new Date();

  const user = {
    id,
    username: overrides.username ?? `testuser${userIdCounter}`,
    email: overrides.email ?? `test${userIdCounter}@example.com`,
    password: overrides.password ?? '$2b$12$hashedpassword',
    firstName: overrides.firstName ?? 'Test',
    lastName: overrides.lastName ?? 'User',
    role: overrides.role ?? Role.USER,
    avatar: 'avatar' in overrides ? overrides.avatar : null,
    emailVerifiedAt: 'emailVerifiedAt' in overrides ? overrides.emailVerifiedAt : now,
    emailVerificationToken:
      'emailVerificationToken' in overrides ? overrides.emailVerificationToken : undefined,
    emailVerificationTokenExpiresAt:
      'emailVerificationTokenExpiresAt' in overrides
        ? overrides.emailVerificationTokenExpiresAt
        : undefined,
    passwordResetToken:
      'passwordResetToken' in overrides ? overrides.passwordResetToken : undefined,
    passwordResetTokenExpiresAt:
      'passwordResetTokenExpiresAt' in overrides
        ? overrides.passwordResetTokenExpiresAt
        : undefined,
    sessions: overrides.sessions ?? [],
    auditLogs: overrides.auditLogs ?? [],
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
    deletedAt: 'deletedAt' in overrides ? overrides.deletedAt : undefined,
    get isEmailVerified() {
      return !!this.emailVerifiedAt;
    },
  } as User;

  return user;
};

export const createUnverifiedUser = (overrides: Partial<User> = {}): User => {
  const futureExpiry = new Date();
  futureExpiry.setHours(futureExpiry.getHours() + 24);

  return createMockUser({
    emailVerifiedAt: undefined,
    emailVerificationToken: 'verification-token-64-chars-long-0123456789abcdef0123456789abcdef',
    emailVerificationTokenExpiresAt: futureExpiry,
    ...overrides,
  });
};

export const createAdminUser = (overrides: Partial<User> = {}): User => {
  return createMockUser({
    role: Role.ADMIN,
    ...overrides,
  });
};
