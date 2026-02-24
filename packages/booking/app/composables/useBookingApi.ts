import { ofetch } from 'ofetch';
import { BookingApiError } from '~/lib/api-error';
import type {
  PublicBookingFormResponseDto,
  PublicBookingSubmitDto,
  PublicBookingSubmissionResponseDto,
  PublicAppointmentResponseDto,
  CancelAppointmentDto,
  PublicAvailabilityQueryDto,
  PublicAvailabilityResponseDto,
} from '~/types';

export interface BookingApi {
  getFormBySlug(
    orgSlug: string,
    calendarSlug: string,
    formSlug: string,
  ): Promise<PublicBookingFormResponseDto>;
  submit(
    calendarFormId: string,
    payload: PublicBookingSubmitDto,
  ): Promise<PublicBookingSubmissionResponseDto>;
  getAvailability(
    calendarFormId: string,
    query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto>;
  getByConfirmationToken(token: string): Promise<PublicAppointmentResponseDto>;
  confirmByToken(token: string): Promise<PublicAppointmentResponseDto>;
  getByCancellationToken(token: string): Promise<PublicAppointmentResponseDto>;
  cancelByToken(token: string, payload?: CancelAppointmentDto): Promise<void>;
}

export function useBookingApi(): BookingApi {
  const config = useRuntimeConfig();
  const { locale } = useI18n();

  // Use server-side API URL during SSR (Docker internal), public URL on client
  const baseURL = import.meta.server
    ? (config.apiBaseUrl as string)
    : (config.public.apiBaseUrl as string);

  const apiFetch = ofetch.create({
    baseURL,
    onRequest({ options }) {
      options.headers.set('x-lang', locale.value);
    },
    onResponseError({ response }) {
      throw BookingApiError.fromFetchError({
        statusCode: response.status,
        data: response._data,
      });
    },
  });

  return {
    getFormBySlug(
      orgSlug: string,
      calendarSlug: string,
      formSlug: string,
    ): Promise<PublicBookingFormResponseDto> {
      return apiFetch(`/public/book/${orgSlug}/${calendarSlug}/${formSlug}`);
    },

    submit(
      calendarFormId: string,
      payload: PublicBookingSubmitDto,
    ): Promise<PublicBookingSubmissionResponseDto> {
      return apiFetch(`/public/book/${calendarFormId}`, {
        method: 'POST',
        body: payload,
      });
    },

    getAvailability(
      calendarFormId: string,
      query: PublicAvailabilityQueryDto,
    ): Promise<PublicAvailabilityResponseDto> {
      return apiFetch(`/public/book/${calendarFormId}/availability`, {
        params: query,
      });
    },

    getByConfirmationToken(token: string): Promise<PublicAppointmentResponseDto> {
      return apiFetch(`/public/book/appointment/confirm/${token}`);
    },

    confirmByToken(token: string): Promise<PublicAppointmentResponseDto> {
      return apiFetch(`/public/book/appointment/confirm/${token}`, {
        method: 'POST',
      });
    },

    getByCancellationToken(token: string): Promise<PublicAppointmentResponseDto> {
      return apiFetch(`/public/book/appointment/cancel/${token}`);
    },

    cancelByToken(token: string, payload?: CancelAppointmentDto): Promise<void> {
      return apiFetch(`/public/book/appointment/cancel/${token}`, {
        method: 'POST',
        body: payload,
      });
    },
  };
}
