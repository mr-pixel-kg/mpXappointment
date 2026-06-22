import { computed, type ComputedRef } from 'vue';
import {
  useRoute,
  type HistoryState,
  type RouteLocationNormalizedLoaded,
  type RouteLocationRaw,
} from 'vue-router';

const ALLOWED_RETURN_ROUTES = new Set<string>([
  'admin-user-detail',
  'admin-form-detail',
  'admin-calendar-detail',
  'admin-organization-detail',
  'admin-audit-detail',
  'admin-booking-registry-detail',
  'admin-users',
  'admin-forms',
  'admin-calendars',
  'admin-organizations',
  'admin-audit',
  'admin-booking-registry',
  'admin-overview',
  'admin-storage',
  'calendar-settings-general',
  'calendar-settings-availability',
  'calendar-settings-appointments',
  'calendar-settings-members',
  'calendar-settings-forms',
  'calendar-settings-plugins',
  'form-settings-general',
  'form-settings-builder',
  'form-settings-members',
  'organization-forms',
  'organization-calendars',
]);

export interface ReturnContext {
  returnTo: string;
  returnParams: Record<string, string>;
}

function toScalarParams(params: Record<string, unknown>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') {
      result[key] = value;
    }
  }
  return result;
}

export function buildReturnState(route: RouteLocationNormalizedLoaded): HistoryState | undefined {
  if (typeof route.name !== 'string' || !ALLOWED_RETURN_ROUTES.has(route.name)) {
    return undefined;
  }
  return {
    returnTo: route.name,
    returnParams: toScalarParams(route.params),
  };
}

export function readReturnState(): ReturnContext | null {
  if (typeof window === 'undefined') return null;
  const state = window.history.state as Record<string, unknown> | null;
  if (!state || typeof state !== 'object') return null;

  const returnTo = state.returnTo;
  if (typeof returnTo !== 'string' || !ALLOWED_RETURN_ROUTES.has(returnTo)) {
    return null;
  }

  const rawParams = state.returnParams;
  const returnParams =
    rawParams && typeof rawParams === 'object' && !Array.isArray(rawParams)
      ? toScalarParams(rawParams as Record<string, unknown>)
      : {};

  return { returnTo, returnParams };
}

export function resolveBackTarget(
  context: ReturnContext | null,
  fallback: RouteLocationRaw,
): RouteLocationRaw {
  if (context) {
    return { name: context.returnTo, params: context.returnParams };
  }
  return fallback;
}

export function useBackTarget(fallback: () => RouteLocationRaw): {
  backTarget: ComputedRef<RouteLocationRaw>;
} {
  const route = useRoute();

  const backTarget = computed<RouteLocationRaw>(() => {
    void route.fullPath;
    return resolveBackTarget(readReturnState(), fallback());
  });

  return { backTarget };
}
