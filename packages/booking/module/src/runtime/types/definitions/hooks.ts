import type { FormStep } from './form.types';
import type { PublicBookingSubmissionResponseDto } from './public-booking.types';

export interface BookingRuntimeHooks {
  'booking:before-submit': (payload: { data: Record<string, unknown>; cancel: () => void }) => void;
  'booking:after-submit': (payload: { result: PublicBookingSubmissionResponseDto }) => void;
  'booking:submit-error': (payload: { error: unknown; retryable: boolean }) => void;
  'booking:step-change': (payload: { from: number; to: number; step: FormStep | null }) => void;
  'booking:validation-error': (payload: { stepId: string; errors: Record<string, string> }) => void;
}

declare module '#app' {
  interface RuntimeNuxtHooks {
    'booking:before-submit': BookingRuntimeHooks['booking:before-submit'];
    'booking:after-submit': BookingRuntimeHooks['booking:after-submit'];
    'booking:submit-error': BookingRuntimeHooks['booking:submit-error'];
    'booking:step-change': BookingRuntimeHooks['booking:step-change'];
    'booking:validation-error': BookingRuntimeHooks['booking:validation-error'];
  }
}
