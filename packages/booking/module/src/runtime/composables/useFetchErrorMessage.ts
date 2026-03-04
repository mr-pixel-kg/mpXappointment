import { computed, type Ref } from 'vue';
import { useI18n, BookingApiError, getErrorMessageKey } from '#imports';

export function useFetchErrorMessage(
  fetchError: Ref<Error | null | undefined>,
  notFoundKey: string,
) {
  const { t } = useI18n();

  return computed(() => {
    if (!fetchError.value) return '';
    const cause = (fetchError.value as { cause?: unknown }).cause ?? fetchError.value;
    if (cause instanceof BookingApiError) {
      if (cause.statusCode === 404) return t(notFoundKey);
      return t(getErrorMessageKey(cause));
    }
    return t('publicBooking.errors.networkError');
  });
}
