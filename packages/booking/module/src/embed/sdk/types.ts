export interface EmbedConfig {
  org: string;
  calendar: string;
  form: string;
  apiUrl?: string;
  bookingUrl?: string;
  theme?: ThemeConfig;
  locale?: string;
  preset?: string;
  prefill?: PrefillConfig;
  utm?: UtmConfig;
  hideHeader?: boolean;
  transparent?: boolean;
  redirectUrl?: string;
}

export interface ThemeConfig {
  primaryColor?: string;
  borderRadius?: string;
  fontFamily?: string;
  darkMode?: boolean | 'auto';
}

export interface PrefillConfig {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  duration?: number;
  [customFieldId: string]: unknown;
}

export interface UtmConfig {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
}

export interface InlineConfig extends EmbedConfig {
  target: string | HTMLElement;
}

export interface PopupConfig extends EmbedConfig {
  trigger?: string | HTMLElement;
}

export interface FloatingButtonConfig extends EmbedConfig {
  buttonText?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  buttonPosition?: 'bottom-right' | 'bottom-left';
  buttonIcon?: boolean;
}

export type EmbedEvent =
  | 'ready'
  | 'formStarted'
  | 'stepChanged'
  | 'dateSelected'
  | 'timeSelected'
  | 'booked'
  | 'error'
  | 'closed'
  | 'resized';

export interface BookingInstance {
  on(event: EmbedEvent, callback: EventCallback): BookingInstance;
  off(event: EmbedEvent, callback: EventCallback): BookingInstance;
  open(): void;
  close(): void;
  destroy(): void;
}

export type EventCallback = (payload: Record<string, unknown>) => void;

export const MESSAGE_PREFIX = 'mpxappointment:';

export const EMBED_EVENT_MAP: Record<string, EmbedEvent> = {
  'mpxappointment:ready': 'ready',
  'mpxappointment:form-started': 'formStarted',
  'mpxappointment:step-changed': 'stepChanged',
  'mpxappointment:date-selected': 'dateSelected',
  'mpxappointment:time-selected': 'timeSelected',
  'mpxappointment:booked': 'booked',
  'mpxappointment:error': 'error',
  'mpxappointment:close-request': 'closed',
  'mpxappointment:resize': 'resized',
};
