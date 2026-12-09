import { Permission } from '../../rbac/rbac.types';

export interface ActiveUserData {
  userId: string;
  sessionId: string | null;
  impersonatorId?: string;
  apiKeyId?: string;
  apiKeyScopes?: Permission[];
  apiKeyOrganizationId?: string;
}
