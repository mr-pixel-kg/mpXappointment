import {
  getMicrosoftApiErrorStatus,
  getMicrosoftRetryAfterMs,
  isMicrosoftAuthError,
  isMicrosoftForbiddenError,
  isMicrosoftNotFoundError,
  isMicrosoftThrottledError,
  isMicrosoftTransientError,
} from './microsoft-api-error';

describe('getMicrosoftApiErrorStatus', () => {
  it.each([
    ['statusCode', { statusCode: 429 }, 429],
    ['status', { status: 503 }, 503],
    ['nested response status', { response: { status: 500 } }, 500],
    ['numeric string', { statusCode: '404' }, 404],
  ])('reads the status from %s', (_label, error, expected) => {
    expect(getMicrosoftApiErrorStatus(error)).toBe(expected);
  });

  it.each([
    ['a non-object', 'boom'],
    ['null', null],
    ['an object without a status', { message: 'boom' }],
    ['a non-numeric string status', { statusCode: 'unavailable' }],
  ])('returns undefined for %s', (_label, error) => {
    expect(getMicrosoftApiErrorStatus(error)).toBeUndefined();
  });
});

describe('error classification', () => {
  it.each([
    [{ statusCode: 401 }, true],
    [{ code: 'InvalidAuthenticationToken' }, true],
    [{ body: '{"error":{"code":"InteractionRequired"}}' }, true],
    [{ statusCode: 403 }, false],
  ])('isMicrosoftAuthError(%p) === %s', (error, expected) => {
    expect(isMicrosoftAuthError(error)).toBe(expected);
  });

  it.each([
    [{ statusCode: 403 }, true],
    [{ code: 'ErrorAccessDenied' }, true],
    [{ statusCode: 401 }, false],
  ])('isMicrosoftForbiddenError(%p) === %s', (error, expected) => {
    expect(isMicrosoftForbiddenError(error)).toBe(expected);
  });

  it.each([
    [{ statusCode: 429 }, true],
    [{ code: 'ActivityLimitReached' }, true],
    [{ statusCode: 500 }, false],
  ])('isMicrosoftThrottledError(%p) === %s', (error, expected) => {
    expect(isMicrosoftThrottledError(error)).toBe(expected);
  });

  it.each([
    [{ statusCode: 404 }, true],
    [{ statusCode: 410 }, true],
    [{ statusCode: 400 }, false],
  ])('isMicrosoftNotFoundError(%p) === %s', (error, expected) => {
    expect(isMicrosoftNotFoundError(error)).toBe(expected);
  });

  it.each([
    [{ statusCode: 429 }, true],
    [{ statusCode: 500 }, true],
    [{ statusCode: 502 }, true],
    [{ statusCode: 503 }, true],
    [{ statusCode: 504 }, true],
    [{ code: 'ApplicationThrottled' }, true],
    [{ statusCode: 403 }, false],
    [{ statusCode: 404 }, false],
    [{ statusCode: 400 }, false],
  ])('isMicrosoftTransientError(%p) === %s', (error, expected) => {
    expect(isMicrosoftTransientError(error)).toBe(expected);
  });

  it('reads a code nested directly on the parsed body', () => {
    expect(isMicrosoftThrottledError({ body: { code: 'TooManyRequests' } })).toBe(true);
  });

  it('ignores an unparseable body instead of throwing', () => {
    expect(isMicrosoftAuthError({ body: 'not json' })).toBe(false);
  });
});

describe('getMicrosoftRetryAfterMs', () => {
  it('reads Retry-After from a Headers-like object', () => {
    const error = {
      statusCode: 429,
      headers: { get: (key: string) => (key.toLowerCase() === 'retry-after' ? '2' : null) },
    };

    expect(getMicrosoftRetryAfterMs(error)).toBe(2000);
  });

  it('reads Retry-After from a plain header record regardless of casing', () => {
    expect(getMicrosoftRetryAfterMs({ headers: { 'retry-after': '5' } })).toBe(5000);
    expect(getMicrosoftRetryAfterMs({ headers: { 'Retry-After': 5 } })).toBe(5000);
  });

  it('supports an HTTP date value', () => {
    const future = new Date(Date.now() + 10_000).toUTCString();

    const result = getMicrosoftRetryAfterMs({ headers: { 'retry-after': future } });

    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThanOrEqual(10_000);
  });

  it('clamps a past HTTP date to zero', () => {
    const past = new Date(Date.now() - 10_000).toUTCString();

    expect(getMicrosoftRetryAfterMs({ headers: { 'retry-after': past } })).toBe(0);
  });

  it('returns undefined when the header is absent or unusable', () => {
    expect(getMicrosoftRetryAfterMs({ statusCode: 429 })).toBeUndefined();
    expect(getMicrosoftRetryAfterMs({ headers: {} })).toBeUndefined();
    expect(getMicrosoftRetryAfterMs({ headers: { 'retry-after': 'soon' } })).toBeUndefined();
    expect(getMicrosoftRetryAfterMs(null)).toBeUndefined();
  });
});
