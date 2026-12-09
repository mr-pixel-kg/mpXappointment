import { watch } from 'vue';
import { useEmbedMessaging, useI18n, useRoute, type useBooking } from '#imports';

function decodeBase64Json(encoded: string | undefined): Record<string, unknown> | undefined {
  if (!encoded) return undefined;
  try {
    return JSON.parse(atob(encoded));
  } catch {
    return undefined;
  }
}

function toSnakeCase(value: string): string {
  return value.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

export function useEmbedBooking(booking: ReturnType<typeof useBooking>) {
  const route = useRoute();
  const { setLocale } = useI18n();
  const { postToParent, onParentMessage, applyTheme } = useEmbedMessaging();

  const hideHeader = route.query.hideHeader === 'true';
  const isTransparent = route.query.transparent === 'true';
  const redirectUrl = route.query.redirectUrl as string | undefined;

  function queryString(key: string): string | undefined {
    const val = route.query[key];
    if (Array.isArray(val)) return val[0] ?? undefined;
    return val ?? undefined;
  }

  const prefillData = decodeBase64Json(queryString('prefill'));
  const themeData = decodeBase64Json(queryString('theme'));
  const localeParam = queryString('locale');

  if (import.meta.client) {
    if (themeData) {
      applyTheme(themeData as Parameters<typeof applyTheme>[0]);
    }
    if (isTransparent) {
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
    }
    if (localeParam && (localeParam === 'en' || localeParam === 'de')) {
      setLocale(localeParam);
    }
  }

  function applyPrefill() {
    if (!prefillData) return;
    for (const [key, value] of Object.entries(prefillData)) {
      booking.updateValue(toSnakeCase(key), value);
    }
  }

  watch(
    () => booking.currentStepIndex.value,
    (stepIndex) => {
      const step = booking.visibleSteps.value[stepIndex];
      postToParent('step-changed', {
        stepIndex,
        stepTitle: step?.title ?? '',
        totalSteps: booking.visibleSteps.value.length,
      });
    },
  );

  watch(
    () => booking.submissionResult.value,
    (result) => {
      if (result) {
        postToParent('booked', {
          appointmentId: result.appointmentId,
          status: result.status,
        });

        if (redirectUrl) {
          const resolvedUrl = redirectUrl
            .replace('{appointmentId}', result.appointmentId ?? '')
            .replace('{status}', result.status ?? '');
          postToParent('redirect', { url: resolvedUrl });
        }
      }
    },
  );

  watch(
    () => booking.submitError.value,
    (error) => {
      if (error) {
        postToParent('error', {
          message: error.message,
          retryable: error.retryable,
        });
      }
    },
  );

  onParentMessage('close', () => {
    postToParent('close-request');
  });

  function handleSubmit(data: Record<string, unknown>) {
    postToParent('form-started');
    booking.submitBooking(data);
  }

  return { hideHeader, applyPrefill, handleSubmit };
}
