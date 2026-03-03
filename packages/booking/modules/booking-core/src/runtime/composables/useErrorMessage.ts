import { computed, type Ref } from 'vue';
import { useI18n } from '#imports';
import { BookingApiError, getErrorMessageKey } from '../utils/api-error';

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
