import axios from 'axios';
import { i18n } from '@/i18n';
import type {
  PublicBookingFormResponseDto,
  PublicBookingSubmitDto,
  PublicBookingSubmissionResponseDto,
  PublicAppointmentResponseDto,
  CancelAppointmentDto,
  PublicAvailabilityQueryDto,
  PublicAvailabilityResponseDto,
} from '@/types';

const publicClient = axios.create({
  baseURL: import.meta.env.DASHBOARD_API_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

publicClient.interceptors.request.use((config) => {
  config.headers['x-lang'] = i18n.global.locale.value;
  return config;
});

export const publicBookingApi = {
  getForm: async (calendarFormId: string): Promise<PublicBookingFormResponseDto> => {
    const { data } = await publicClient.get<PublicBookingFormResponseDto>(
      `/public/book/${calendarFormId}`,
    );
    return data;
  },

  getFormBySlug: async (
    orgSlug: string,
    calendarSlug: string,
    calendarFormSlug: string,
  ): Promise<PublicBookingFormResponseDto> => {
    const { data } = await publicClient.get<PublicBookingFormResponseDto>(
      `/public/book/${orgSlug}/${calendarSlug}/${calendarFormSlug}`,
    );
    return data;
  },

  submit: async (
    calendarFormId: string,
    payload: PublicBookingSubmitDto,
  ): Promise<PublicBookingSubmissionResponseDto> => {
    const { data } = await publicClient.post<PublicBookingSubmissionResponseDto>(
      `/public/book/${calendarFormId}`,
      payload,
    );
    return data;
  },

  getByConfirmationToken: async (token: string): Promise<PublicAppointmentResponseDto> => {
    const { data } = await publicClient.get<PublicAppointmentResponseDto>(
      `/public/book/appointment/confirm/${token}`,
    );
    return data;
  },

  confirmByToken: async (token: string): Promise<PublicAppointmentResponseDto> => {
    const { data } = await publicClient.post<PublicAppointmentResponseDto>(
      `/public/book/appointment/confirm/${token}`,
    );
    return data;
  },

  getByCancellationToken: async (token: string): Promise<PublicAppointmentResponseDto> => {
    const { data } = await publicClient.get<PublicAppointmentResponseDto>(
      `/public/book/appointment/cancel/${token}`,
    );
    return data;
  },

  cancelByToken: async (token: string, payload?: CancelAppointmentDto): Promise<void> => {
    await publicClient.post(`/public/book/appointment/cancel/${token}`, payload);
  },

  getAvailability: async (
    calendarFormId: string,
    query: PublicAvailabilityQueryDto,
  ): Promise<PublicAvailabilityResponseDto> => {
    const { data } = await publicClient.get<PublicAvailabilityResponseDto>(
      `/public/book/${calendarFormId}/availability`,
      { params: query },
    );
    return data;
  },
};
