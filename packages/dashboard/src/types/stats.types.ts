import type { AppointmentTimeKind } from './appointment.types';

export interface StatValue {
  value: number;
  previousValue: number;
  delta: number;
  deltaPercent: number;
}

export interface StatValueWithUnit extends StatValue {
  unit: string;
}

export interface DailySeriesItem {
  date: string;
  value: number;
}

export interface HourlySeriesItem {
  hour: number;
  value: number;
}

export interface MonthlySeriesItem {
  month: string;
  value: number;
}

export interface AppointmentSeries {
  hourly: HourlySeriesItem[];
  daily: DailySeriesItem[];
  monthly: MonthlySeriesItem[];
}

export interface AppointmentStats {
  today: StatValue;
  week: StatValue;
  month: StatValue;
  total: StatValue;
  series: AppointmentSeries;
}

export interface StatusStats {
  pendingCount: StatValue;
  cancellationRate: StatValueWithUnit;
}

export interface ClientStats {
  newClients: StatValue;
}

export type AnalyticsPeriod = 'today' | 'week' | 'month' | 'total';

export interface CalendarBreakdownItem {
  calendarId: string;
  calendarName: string;
  calendarColor: string | null;
  count: number;
  percentage: number;
}

export interface PeakDayItem {
  dayOfWeek: number;
  dayName: string;
  count: number;
  percentage: number;
}

export interface AnalyticsStats {
  period: AnalyticsPeriod;
  calendarBreakdown: CalendarBreakdownItem[];
  peakDays: PeakDayItem[];
}

export interface QuotaItem {
  used: number;
  limit: number | null;
}

export interface QuotasStats {
  calendars: QuotaItem;
  forms: QuotaItem;
  members: QuotaItem;
}

export interface AttendeeInfo {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  salutation?: string;
  company?: string;
  jobTitle?: string;
  website?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

export interface UpcomingAppointment {
  id: string;
  start: string;
  end: string;
  timeKind: AppointmentTimeKind;
  startDate: string | null;
  endDate: string | null;
  status: string;
  attendeeInfo: AttendeeInfo | null;
  calendarId: string;
  calendarName: string;
  createdAt: string;
  confirmedAt: string | null;
  groupId?: string | null;
}

export interface UpcomingStats {
  appointments: UpcomingAppointment[];
}

export interface RecentActivityItem {
  id: string;
  eventType: string;
  resourceType: string;
  status: string;
  createdAt: string;
  resourceName?: string;
}

export interface ActivityStats {
  activity: RecentActivityItem[];
}
