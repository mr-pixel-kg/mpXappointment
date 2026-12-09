import {
  useRuntimeConfig,
  useI18n,
  BookingApiError,
  type PublicBookingFormResponseDto,
  type PublicBookingSubmitDto,
  type PublicBookingSubmissionResponseDto,
  type PublicAppointmentResponseDto,
  type CancelAppointmentDto,
  type PublicAvailabilityQueryDto,
  type PublicAvailabilityResponseDto,
  type PublicDayAvailabilityQueryDto,
  type PublicDayAvailabilityResponseDto,
  type ResolvedBookingLinkPresetDto,
  type PublicGroupBookingResponseDto,
  type PublicGroupBookingSubmissionResponseDto,
} from '#imports';
import { ofetch } from 'ofetch';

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
  getDayAvailability(
    calendarFormId: string,
    query: PublicDayAvailabilityQueryDto,
  ): Promise<PublicDayAvailabilityResponseDto>;
  getByConfirmationToken(token: string): Promise<PublicAppointmentResponseDto>;
  confirmByToken(token: string): Promise<PublicAppointmentResponseDto>;
  getByCancellationToken(token: string): Promise<PublicAppointmentResponseDto>;
  cancelByToken(token: string, payload?: CancelAppointmentDto): Promise<void>;
  resolvePreset(token: string): Promise<ResolvedBookingLinkPresetDto>;
  getGroupByToken(token: string): Promise<PublicGroupBookingResponseDto>;
  getGroupAvailability(
    token: string,
    query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto>;
  submitGroup(
    token: string,
    payload: PublicBookingSubmitDto,
  ): Promise<PublicGroupBookingSubmissionResponseDto>;
}

export function useBookingApi(): BookingApi {
  const config = useRuntimeConfig();
  const { locale } = useI18n();

  const baseURL = import.meta.server
    ? (config.apiBaseUrl as string)
    : (config.public.apiBaseUrl as string);

  const apiFetch = ofetch.create({
    baseURL,
    timeout: 30_000,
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

    getDayAvailability(
      calendarFormId: string,
      query: PublicDayAvailabilityQueryDto,
    ): Promise<PublicDayAvailabilityResponseDto> {
      return apiFetch(`/public/book/${calendarFormId}/availability/days`, {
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

    resolvePreset(token: string): Promise<ResolvedBookingLinkPresetDto> {
      return apiFetch(`/public/book/resolve-preset/${token}`);
    },

    getGroupByToken(token: string): Promise<PublicGroupBookingResponseDto> {
      return apiFetch(`/public/group-book/${encodeURIComponent(token)}`);
    },

    getGroupAvailability(
      token: string,
      query: PublicAvailabilityQueryDto,
    ): Promise<PublicAvailabilityResponseDto> {
      return apiFetch(`/public/group-book/${encodeURIComponent(token)}/availability`, {
        params: query,
      });
    },

    submitGroup(
      token: string,
      payload: PublicBookingSubmitDto,
    ): Promise<PublicGroupBookingSubmissionResponseDto> {
      return apiFetch(`/public/group-book/${encodeURIComponent(token)}`, {
        method: 'POST',
        body: payload,
      });
    },
  };
}
