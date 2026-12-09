import { computed, ref, watch, type ComputedRef } from 'vue';
import { useNow, useThrottleFn } from '@vueuse/core';
import {
  computeSchemaHash,
  useBookingStore,
  useI18n,
  useNuxtApp,
  useRoute,
  useRuntimeConfig,
  type BookingSource,
} from '#imports';

const SAVE_THROTTLE_MS = 500;
const RELATIVE_TIME_TICK_MS = 30_000;
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 7;

interface BookingPersistence {
  enabled: boolean;
  hasResumable: ComputedRef<boolean>;
  savedAt: ComputedRef<number | null>;
  savedAgo: ComputedRef<string>;
  stepNumber: ComputedRef<number>;
  totalSteps: ComputedRef<number>;
  restore: () => void;
  discard: () => void;
}

function resolveScope(
  source: BookingSource | null,
  orgSlug: string,
  calendarSlug: string,
  formSlug: string,
): string | null {
  if (source?.kind === 'group') return `group:${source.token}`;
  if (!orgSlug || !calendarSlug || !formSlug) return null;
  return `${orgSlug}/${calendarSlug}/${formSlug}`;
}

function inert(): BookingPersistence {
  return {
    enabled: false,
    hasResumable: computed(() => false),
    savedAt: computed(() => null),
    savedAgo: computed(() => ''),
    stepNumber: computed(() => 0),
    totalSteps: computed(() => 0),
    restore: () => {},
    discard: () => {},
  };
}

function humanizeRelative(timestamp: number, now: number, locale: string): string {
  const diffMs = timestamp - now;
  const sign = diffMs < 0 ? -1 : 1;
  const absSec = Math.round(Math.abs(diffMs) / 1000);
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (absSec < 60) return formatter.format(sign * absSec, 'second');
  const absMin = Math.round(absSec / 60);
  if (absMin < 60) return formatter.format(sign * absMin, 'minute');
  const absHr = Math.round(absMin / 60);
  if (absHr < 24) return formatter.format(sign * absHr, 'hour');
  return formatter.format(sign * Math.round(absHr / 24), 'day');
}

const NUXT_KEY = '$bookingPersistence';

export function useBookingPersistence(): BookingPersistence {
  const nuxtApp = useNuxtApp();
  const existing = (nuxtApp as unknown as Record<string, BookingPersistence | undefined>)[NUXT_KEY];
  if (existing) return existing;

  if (!import.meta.client) return inert();

  const config = useRuntimeConfig();
  if (config.public.bookingResumeEnabled === false) {
    const i = inert();
    (nuxtApp as unknown as Record<string, BookingPersistence>)[NUXT_KEY] = i;
    return i;
  }

  const route = useRoute();
  const store = useBookingStore();
  const scope = resolveScope(
    store.source,
    (config.public.organizationSlug as string) || (route.params.orgSlug as string) || '',
    (route.params.calendarSlug as string) || '',
    (route.params.formSlug as string) || '',
  );

  if (!scope) {
    const i = inert();
    (nuxtApp as unknown as Record<string, BookingPersistence>)[NUXT_KEY] = i;
    return i;
  }

  const ttlMs = Number(config.public.bookingResumeTtlMs) || DEFAULT_TTL_MS;
  const now = useNow({ interval: RELATIVE_TIME_TICK_MS });
  const { locale } = useI18n();

  const isDraftValid = (savedAt: number, draftScope: string, draftSchemaHash: string) => {
    if (draftScope !== scope) return false;
    if (Date.now() - savedAt > ttlMs) return false;
    const currentHash = computeSchemaHash(store.formSchema);
    if (!currentHash || draftSchemaHash !== currentHash) return false;
    return true;
  };

  const draftWasValidOnLoad =
    !!store.draft &&
    isDraftValid(store.draft.savedAt, store.draft.scope, store.draft.schemaHash) &&
    Object.keys(store.draft.values).length > 0;

  if (store.draft && !draftWasValidOnLoad) {
    store.clearDraft();
  } else if (draftWasValidOnLoad) {
    store.applyDraft(scope);
  }

  const dismissed = ref(!draftWasValidOnLoad);

  const persistDraft = useThrottleFn(
    () => {
      if (!store.formData) return;
      if (store.submissionResult || store.isSubmitting) return;
      store.saveDraft(scope);
    },
    SAVE_THROTTLE_MS,
    true,
    true,
  );

  store.$subscribe(
    (mutation, state) => {
      if (state.submissionResult || state.isSubmitting) return;
      if (!state.formData) return;
      persistDraft();
    },
    { detached: true },
  );

  watch(
    () => store.submissionResult,
    (result) => {
      if (result) store.clearDraft();
    },
  );

  nuxtApp.hook('booking:after-submit', () => {
    store.clearDraft();
    dismissed.value = true;
  });

  const hasResumable = computed<boolean>(() => {
    if (dismissed.value) return false;
    const d = store.draft;
    if (!d) return false;
    return isDraftValid(d.savedAt, d.scope, d.schemaHash) && Object.keys(d.values).length > 0;
  });

  const savedAt = computed(() => store.draft?.savedAt ?? null);
  const savedAgo = computed(() =>
    savedAt.value === null
      ? ''
      : humanizeRelative(savedAt.value, now.value.getTime(), locale.value),
  );
  const stepNumber = computed(() => Math.max(1, store.currentStepIndex + 1));
  const totalSteps = computed(() => store.formSchema?.steps.length ?? 0);

  function restore() {
    dismissed.value = true;
  }

  function discard() {
    store.clearDraft();
    dismissed.value = true;
  }

  const api: BookingPersistence = {
    enabled: true,
    hasResumable,
    savedAt,
    savedAgo,
    stepNumber,
    totalSteps,
    restore,
    discard,
  };
  (nuxtApp as unknown as Record<string, BookingPersistence>)[NUXT_KEY] = api;
  return api;
}
