import type { PaginationQueryDto } from './api.types';

export type ApiKeyStatus = 'active' | 'revoked' | 'expired';

export interface ApiKeyCreatedByDto {
  id: string;
  email: string;
}

export interface ApiKeyResponseDto {
  id: string;
  name: string;
  last4: string;
  scopes: string[];
  status: ApiKeyStatus;
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdBy: ApiKeyCreatedByDto | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyCreatedResponseDto extends ApiKeyResponseDto {
  key: string;
}

export interface CreateApiKeyDto {
  name: string;
  scopes: string[];
  expiresInDays?: number;
}

export interface ApiKeyQueryDto extends PaginationQueryDto {
  status?: ApiKeyStatus;
}
