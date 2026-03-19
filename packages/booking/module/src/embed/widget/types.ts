export interface WidgetData {
  calendarName: string;
  calendarDescription: string | null;
  calendarAvatarUrl: string | null;
  formName: string;
  formDescription: string | null;
  allowedDurations: number[];
  defaultDuration: number | null;
  bookingUrl: string;
}

export interface WidgetTheme {
  primaryColor?: string;
  borderRadius?: string;
  fontFamily?: string;
  darkMode?: boolean | 'auto';
}
