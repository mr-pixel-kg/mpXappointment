import axios, { isAxiosError } from 'axios';
import { getAccessToken, getRefreshToken, isTokenExpired, setTokens } from '@/utils/storage';
import type { AuthResponse } from '@/types';

export type RefreshResult = 'ok' | 'rejected' | 'unavailable';

const REFRESH_LOCK_NAME = 'mpx-auth-refresh';
const REFRESH_TIMEOUT_MS = 10000;
const RETRY_DELAYS_MS = [500, 1000, 2000, 4000];

let inFlight: Promise<RefreshResult> | null = null;

export function isTransientError(error: unknown): boolean {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  if (status === undefined) return true;
  return status >= 500 || status === 408 || status === 429;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestRefresh(refreshToken: string): Promise<RefreshResult> {
  for (let attempt = 0; ; attempt++) {
    try {
      const { data } = await axios.post<AuthResponse>(
        `${import.meta.env.DASHBOARD_API_URL}/auth/refresh`,
        {},
        {
          headers: { Authorization: `Bearer ${refreshToken}` },
          timeout: REFRESH_TIMEOUT_MS,
        },
      );
      if (!data.accessToken || !data.refreshToken) return 'rejected';
      setTokens(data.accessToken, data.refreshToken);
      return 'ok';
    } catch (error) {
      if (!isTransientError(error)) return 'rejected';
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined) return 'unavailable';
      await wait(delay);
    }
  }
}

async function performRefresh(initialRefreshToken: string | null): Promise<RefreshResult> {
  const refreshToken = getRefreshToken();
  if (!refreshToken || isTokenExpired(refreshToken)) return 'rejected';

  if (refreshToken !== initialRefreshToken) {
    const accessToken = getAccessToken();
    if (accessToken && !isTokenExpired(accessToken)) return 'ok';
  }

  return requestRefresh(refreshToken);
}

export function refreshTokens(): Promise<RefreshResult> {
  if (inFlight) return inFlight;

  const initialRefreshToken = getRefreshToken();
  const run = () => performRefresh(initialRefreshToken);
  const locked =
    typeof navigator !== 'undefined' && navigator.locks
      ? navigator.locks.request(REFRESH_LOCK_NAME, run)
      : run();

  inFlight = locked.finally(() => {
    inFlight = null;
  });
  return inFlight;
}
