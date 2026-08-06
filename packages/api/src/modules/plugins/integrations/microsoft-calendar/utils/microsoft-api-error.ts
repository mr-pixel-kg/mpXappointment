import {
  MicrosoftAuthRevokedError,
  MicrosoftThrottledError,
} from '../types/microsoft-calendar.types';

interface MicrosoftApiErrorShape {
  statusCode?: unknown;
  status?: unknown;
  code?: unknown;
  message?: unknown;
  headers?: unknown;
  body?: unknown;
  response?: {
    status?: unknown;
  };
}

const AUTH_ERROR_CODES = [
  'InvalidAuthenticationToken',
  'CompactToken_ParsingFailure',
  'invalid_grant',
  'InteractionRequired',
];

const FORBIDDEN_ERROR_CODES = ['ErrorAccessDenied', 'AccessDenied', 'Authorization_RequestDenied'];

const THROTTLED_ERROR_CODES = ['TooManyRequests', 'ApplicationThrottled', 'ActivityLimitReached'];

const TRANSIENT_STATUS_CODES = [429, 500, 502, 503, 504];

function asErrorShape(error: unknown): MicrosoftApiErrorShape | null {
  return typeof error === 'object' && error !== null ? (error as MicrosoftApiErrorShape) : null;
}

function parseJsonSafely(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

function getErrorCode(error: unknown): string | undefined {
  const shape = asErrorShape(error);
  if (!shape) return undefined;

  if (typeof shape.code === 'string') return shape.code;

  const body = shape.body;
  const parsedBody: unknown = typeof body === 'string' ? parseJsonSafely(body) : body;

  const bodyShape = asErrorShape(parsedBody);
  if (!bodyShape) return undefined;

  if (typeof bodyShape.code === 'string') return bodyShape.code;

  const nested = asErrorShape((bodyShape as { error?: unknown }).error);
  if (typeof nested?.code === 'string') return nested.code;

  return undefined;
}

function readHeader(error: unknown, name: string): string | undefined {
  const shape = asErrorShape(error);
  const headers = shape?.headers as { get?: (key: string) => string | null } | undefined;

  if (headers && typeof headers.get === 'function') {
    const value = headers.get(name);
    if (typeof value === 'string' && value.length > 0) return value;
  }

  const plain = shape?.headers as Record<string, unknown> | undefined;
  if (plain && typeof plain === 'object') {
    for (const key of Object.keys(plain)) {
      if (key.toLowerCase() === name.toLowerCase()) {
        const value = plain[key];
        if (typeof value === 'string' && value.length > 0) return value;
        if (typeof value === 'number') return String(value);
      }
    }
  }

  return undefined;
}

export function getMicrosoftApiErrorStatus(error: unknown): number | undefined {
  const shape = asErrorShape(error);
  if (!shape) return undefined;

  for (const candidate of [shape.statusCode, shape.status, shape.response?.status]) {
    if (typeof candidate === 'number') return candidate;
    if (typeof candidate === 'string' && /^\d+$/.test(candidate)) return Number(candidate);
  }
  return undefined;
}

export function getMicrosoftRetryAfterMs(error: unknown): number | undefined {
  if (error instanceof MicrosoftThrottledError) return error.retryAfterMs;

  const value = readHeader(error, 'Retry-After');
  if (!value) return undefined;

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000;

  const asDate = new Date(value).getTime();
  if (!Number.isNaN(asDate)) {
    const delta = asDate - Date.now();
    return delta > 0 ? delta : 0;
  }

  return undefined;
}

export function isMicrosoftAuthError(error: unknown): boolean {
  if (error instanceof MicrosoftAuthRevokedError) return true;
  if (getMicrosoftApiErrorStatus(error) === 401) return true;

  const code = getErrorCode(error);
  return code !== undefined && AUTH_ERROR_CODES.includes(code);
}

export function isMicrosoftForbiddenError(error: unknown): boolean {
  if (getMicrosoftApiErrorStatus(error) === 403) return true;

  const code = getErrorCode(error);
  return code !== undefined && FORBIDDEN_ERROR_CODES.includes(code);
}

export function isMicrosoftThrottledError(error: unknown): boolean {
  if (error instanceof MicrosoftThrottledError) return true;
  if (getMicrosoftApiErrorStatus(error) === 429) return true;

  const code = getErrorCode(error);
  return code !== undefined && THROTTLED_ERROR_CODES.includes(code);
}

export function isMicrosoftNotFoundError(error: unknown): boolean {
  const status = getMicrosoftApiErrorStatus(error);
  return status === 404 || status === 410;
}

export function isMicrosoftTransientError(error: unknown): boolean {
  const status = getMicrosoftApiErrorStatus(error);
  if (status !== undefined && TRANSIENT_STATUS_CODES.includes(status)) return true;

  return isMicrosoftThrottledError(error);
}
