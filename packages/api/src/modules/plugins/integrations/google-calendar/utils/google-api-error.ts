interface GoogleApiErrorShape {
  status?: unknown;
  code?: unknown;
  message?: unknown;
  response?: {
    status?: unknown;
    data?: {
      error?: unknown;
    };
  };
}

function asErrorShape(error: unknown): GoogleApiErrorShape | null {
  return typeof error === 'object' && error !== null ? error : null;
}

export function getGoogleApiErrorStatus(error: unknown): number | undefined {
  const shape = asErrorShape(error);
  if (!shape) return undefined;

  for (const candidate of [shape.status, shape.code, shape.response?.status]) {
    if (typeof candidate === 'number') return candidate;
    if (typeof candidate === 'string' && /^\d+$/.test(candidate)) return Number(candidate);
  }
  return undefined;
}

export function isGoogleNotFoundError(error: unknown): boolean {
  const status = getGoogleApiErrorStatus(error);
  return status === 404 || status === 410;
}

export function isGoogleConflictError(error: unknown): boolean {
  return getGoogleApiErrorStatus(error) === 409;
}

export function isInvalidGrantError(error: unknown): boolean {
  const shape = asErrorShape(error);
  if (!shape) return false;

  if (shape.response?.data?.error === 'invalid_grant') return true;
  return typeof shape.message === 'string' && shape.message.includes('invalid_grant');
}
