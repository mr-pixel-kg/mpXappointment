import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  subDays,
  subWeeks,
  subMonths,
  format,
  eachDayOfInterval,
  eachMonthOfInterval,
} from 'date-fns';
import { Repository } from 'typeorm';

import { Organization } from '../entities/organization.entity';
import { OrganizationQuotaService } from './organization-quota.service';
import {
  type AppointmentStatsResponseDto,
  type DailySeriesItemDto,
  type HourlySeriesItemDto,
  type MonthlySeriesItemDto,
  type StatValueDto,
} from '../dto/stats/appointment-stats.dto';
import { type StatusStatsResponseDto } from '../dto/stats/status-stats.dto';
import { type ClientStatsResponseDto } from '../dto/stats/client-stats.dto';
import {
  AnalyticsPeriod,
  type AnalyticsStatsResponseDto,
  type CalendarBreakdownItemDto,
  type PeakDayItemDto,
} from '../dto/stats/analytics-stats.dto';
import { type QuotasStatsResponseDto } from '../dto/stats/quotas-stats.dto';
import {
  type UpcomingStatsResponseDto,
  type UpcomingAppointmentDto,
} from '../dto/stats/upcoming-stats.dto';
import {
  type ActivityStatsResponseDto,
  type RecentActivityItemDto,
} from '../dto/stats/activity-stats.dto';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    private readonly organizationQuotaService: OrganizationQuotaService,
  ) {}

  private async verifyOrganization(organizationId: string): Promise<Organization> {
    const organization = await this.organizationRepository.findOne({
      where: { id: organizationId },
    });
    if (!organization) {
      throw new NotFoundException('Organization not found');
    }
    return organization;
  }

  private buildStatValue(current: number, previous: number): StatValueDto {
    const delta = current - previous;
    const deltaPercent =
      previous > 0 ? Math.round((delta / previous) * 10000) / 100 : current > 0 ? 100 : 0;
    return { value: current, previousValue: previous, delta, deltaPercent };
  }

  private getUserScopedAppointmentsBase(): string {
    return `
      FROM appointments a
      INNER JOIN calendars c ON c.id = a."calendarId"
      INNER JOIN calendar_members cm ON cm."calendarId" = c.id
      WHERE c."organizationId" = $1 AND cm."userId" = $2
    `;
  }

  async getAppointmentStats(
    organizationId: string,
    userId: string,
  ): Promise<AppointmentStatsResponseDto> {
    const organization = await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;
    const now = new Date();

    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const weekStart = startOfWeek(now, { weekStartsOn: 1 });
    const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const prevTodayStart = subDays(todayStart, 1);
    const prevTodayEnd = subDays(todayEnd, 1);
    const prevWeekStart = subWeeks(weekStart, 1);
    const prevWeekEnd = subWeeks(weekEnd, 1);
    const prevMonthStart = subMonths(monthStart, 1);
    const prevMonthEnd = subMonths(monthEnd, 1);

    const seriesDailyStartMonth = startOfMonth(now);

    const userScopedAppointmentsBase = this.getUserScopedAppointmentsBase();

    const minMonthlyStart = startOfMonth(subMonths(now, 3));

    const orgCreatedMonth = startOfMonth(organization.createdAt);

    const seriesMonthlyStart =
      orgCreatedMonth.getTime() < minMonthlyStart.getTime() ? orgCreatedMonth : minMonthlyStart;

    const [periodCounts, dailySeries, hourlySeries, monthlySeries] = await Promise.all([
      manager.query<
        Array<{
          today: string;
          prevToday: string;
          week: string;
          prevWeek: string;
          month: string;
          prevMonth: string;
          total: string;
        }>
      >(
        `SELECT
          COUNT(*) FILTER (WHERE a."createdAt" >= $3 AND a."createdAt" <= $4) AS today,
          COUNT(*) FILTER (WHERE a."createdAt" >= $5 AND a."createdAt" <= $6) AS "prevToday",
          COUNT(*) FILTER (WHERE a."createdAt" >= $7 AND a."createdAt" <= $8) AS week,
          COUNT(*) FILTER (WHERE a."createdAt" >= $9 AND a."createdAt" <= $10) AS "prevWeek",
          COUNT(*) FILTER (WHERE a."createdAt" >= $11 AND a."createdAt" <= $12) AS month,
          COUNT(*) FILTER (WHERE a."createdAt" >= $13 AND a."createdAt" <= $14) AS "prevMonth",
          COUNT(*) AS total
        ${userScopedAppointmentsBase}`,
        [
          organizationId,
          userId,
          todayStart,
          todayEnd,
          prevTodayStart,
          prevTodayEnd,
          weekStart,
          weekEnd,
          prevWeekStart,
          prevWeekEnd,
          monthStart,
          monthEnd,
          prevMonthStart,
          prevMonthEnd,
        ],
      ),

      manager.query<Array<{ date: string; total: string }>>(
        `SELECT
          DATE(a."createdAt") as date,
          COUNT(*) as total
        ${userScopedAppointmentsBase}
        AND a."createdAt" >= $3 AND a."createdAt" <= $4
        GROUP BY DATE(a."createdAt")
        ORDER BY date ASC`,
        [organizationId, userId, seriesDailyStartMonth, todayEnd],
      ),

      manager.query<Array<{ hour: string; total: string }>>(
        `SELECT
          EXTRACT(HOUR FROM a."createdAt") as hour,
          COUNT(*) as total
        ${userScopedAppointmentsBase}
        AND a."createdAt" >= $3 AND a."createdAt" <= $4
        GROUP BY EXTRACT(HOUR FROM a."createdAt")
        ORDER BY hour ASC`,
        [organizationId, userId, todayStart, todayEnd],
      ),

      manager.query<Array<{ month: string; total: string }>>(
        `SELECT
          TO_CHAR(DATE_TRUNC('month', a."createdAt"), 'YYYY-MM') as month,
          COUNT(*) as total
        ${userScopedAppointmentsBase}
        AND a."createdAt" >= $3 AND a."createdAt" <= $4
        GROUP BY DATE_TRUNC('month', a."createdAt")
        ORDER BY DATE_TRUNC('month', a."createdAt") ASC`,
        [organizationId, userId, seriesMonthlyStart, monthEnd],
      ),
    ]);

    const periodData = periodCounts[0] || {
      today: '0',
      prevToday: '0',
      week: '0',
      prevWeek: '0',
      month: '0',
      prevMonth: '0',
      total: '0',
    };

    const dailySeriesMap = new Map(
      dailySeries.map((d) => [format(new Date(d.date), 'yyyy-MM-dd'), Number(d.total) || 0]),
    );
    const allDays = eachDayOfInterval({ start: seriesDailyStartMonth, end: todayEnd });
    const appointmentDailySeries: DailySeriesItemDto[] = allDays.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      return { date: dateStr, value: dailySeriesMap.get(dateStr) || 0 };
    });

    const hourlySeriesMap = new Map(
      hourlySeries.map((h) => [Number(h.hour), Number(h.total) || 0]),
    );
    const appointmentHourlySeries: HourlySeriesItemDto[] = Array.from(
      { length: 24 },
      (_, hour) => ({
        hour,
        value: hourlySeriesMap.get(hour) || 0,
      }),
    );

    const monthlySeriesMap = new Map(monthlySeries.map((m) => [m.month, Number(m.total) || 0]));
    const allMonths = eachMonthOfInterval({ start: seriesMonthlyStart, end: monthEnd });
    const appointmentMonthlySeries: MonthlySeriesItemDto[] = allMonths.map((month) => {
      const monthStr = format(month, 'yyyy-MM');
      return { month: monthStr, value: monthlySeriesMap.get(monthStr) || 0 };
    });

    return {
      today: this.buildStatValue(Number(periodData.today), Number(periodData.prevToday)),
      week: this.buildStatValue(Number(periodData.week), Number(periodData.prevWeek)),
      month: this.buildStatValue(Number(periodData.month), Number(periodData.prevMonth)),
      total: this.buildStatValue(Number(periodData.total), 0),
      series: {
        hourly: appointmentHourlySeries,
        daily: appointmentDailySeries,
        monthly: appointmentMonthlySeries,
      },
    };
  }

  async getStatusStats(organizationId: string, userId: string): Promise<StatusStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;
    const now = new Date();

    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const prevMonthStart = subMonths(monthStart, 1);
    const prevMonthEnd = subMonths(monthEnd, 1);

    const userScopedAppointmentsBase = this.getUserScopedAppointmentsBase();

    const result = await manager.query<
      Array<{
        pending: string;
        prevPending: string;
        cancelled: string;
        prevCancelled: string;
        total: string;
        prevTotal: string;
      }>
    >(
      `SELECT
        COUNT(*) FILTER (WHERE a.status = 'pending' AND a."createdAt" >= $3 AND a."createdAt" <= $4) AS pending,
        COUNT(*) FILTER (WHERE a.status = 'pending' AND a."createdAt" >= $5 AND a."createdAt" <= $6) AS "prevPending",
        COUNT(*) FILTER (WHERE a.status = 'cancelled' AND a."createdAt" >= $3 AND a."createdAt" <= $4) AS cancelled,
        COUNT(*) FILTER (WHERE a.status = 'cancelled' AND a."createdAt" >= $5 AND a."createdAt" <= $6) AS "prevCancelled",
        COUNT(*) FILTER (WHERE a."createdAt" >= $3 AND a."createdAt" <= $4) AS total,
        COUNT(*) FILTER (WHERE a."createdAt" >= $5 AND a."createdAt" <= $6) AS "prevTotal"
      ${userScopedAppointmentsBase}`,
      [organizationId, userId, monthStart, monthEnd, prevMonthStart, prevMonthEnd],
    );

    const data = result[0] || {
      pending: '0',
      prevPending: '0',
      cancelled: '0',
      prevCancelled: '0',
      total: '0',
      prevTotal: '0',
    };

    const cancelled = Number(data.cancelled) || 0;
    const prevCancelled = Number(data.prevCancelled) || 0;
    const total = Number(data.total) || 0;
    const prevTotal = Number(data.prevTotal) || 0;

    const cancellationRate = total > 0 ? (cancelled / total) * 100 : 0;
    const prevCancellationRate = prevTotal > 0 ? (prevCancelled / prevTotal) * 100 : 0;

    return {
      pendingCount: this.buildStatValue(Number(data.pending), Number(data.prevPending)),
      cancellationRate: {
        ...this.buildStatValue(
          Math.round(cancellationRate * 100) / 100,
          Math.round(prevCancellationRate * 100) / 100,
        ),
        unit: '%',
      },
    };
  }

  async getClientStats(organizationId: string, userId: string): Promise<ClientStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;
    const now = new Date();

    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const prevMonthStart = subMonths(monthStart, 1);
    const prevMonthEnd = subMonths(monthEnd, 1);

    const userScopedAppointmentsBase = this.getUserScopedAppointmentsBase();

    const result = await manager.query<
      Array<{
        newClients: string;
        prevNewClients: string;
      }>
    >(
      `SELECT
        COUNT(DISTINCT a."attendeeInfo"->>'email') FILTER (
          WHERE a."attendeeInfo"->>'email' IS NOT NULL
          AND a."createdAt" >= $3 AND a."createdAt" <= $4
        ) AS "newClients",
        COUNT(DISTINCT a."attendeeInfo"->>'email') FILTER (
          WHERE a."attendeeInfo"->>'email' IS NOT NULL
          AND a."createdAt" >= $5 AND a."createdAt" <= $6
        ) AS "prevNewClients"
      ${userScopedAppointmentsBase}`,
      [organizationId, userId, monthStart, monthEnd, prevMonthStart, prevMonthEnd],
    );

    const data = result[0] || { newClients: '0', prevNewClients: '0' };

    return {
      newClients: this.buildStatValue(Number(data.newClients), Number(data.prevNewClients)),
    };
  }

  async getAnalyticsStats(
    organizationId: string,
    userId: string,
    period: AnalyticsPeriod = AnalyticsPeriod.MONTH,
  ): Promise<AnalyticsStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;
    const now = new Date();

    let startDate: Date;
    let endDate: Date;

    switch (period) {
      case AnalyticsPeriod.TODAY:
        startDate = startOfDay(now);
        endDate = endOfDay(now);
        break;
      case AnalyticsPeriod.WEEK:
        startDate = startOfWeek(now, { weekStartsOn: 1 });
        endDate = endOfWeek(now, { weekStartsOn: 1 });
        break;
      case AnalyticsPeriod.TOTAL:
        startDate = new Date(0);
        endDate = now;
        break;
      case AnalyticsPeriod.MONTH:
      default:
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        break;
    }

    const dateFilter =
      period === AnalyticsPeriod.TOTAL ? '' : 'AND a."createdAt" >= $3 AND a."createdAt" <= $4';
    const queryParams =
      period === AnalyticsPeriod.TOTAL
        ? [organizationId, userId]
        : [organizationId, userId, startDate, endDate];

    const [calendarBreakdown, peakDays] = await Promise.all([
      manager.query<
        Array<{
          calendarId: string;
          calendarName: string;
          calendarColor: string | null;
          count: string;
        }>
      >(
        `SELECT
          c.id as "calendarId",
          c.name as "calendarName",
          c.color as "calendarColor",
          COUNT(*) as count
        FROM appointments a
        INNER JOIN calendars c ON c.id = a."calendarId"
        INNER JOIN calendar_members cm ON cm."calendarId" = c.id
        WHERE c."organizationId" = $1 AND cm."userId" = $2
        ${dateFilter}
        GROUP BY c.id, c.name, c.color
        ORDER BY count DESC`,
        queryParams,
      ),

      manager.query<Array<{ dayOfWeek: string; count: string }>>(
        `SELECT EXTRACT(DOW FROM a."createdAt") AS "dayOfWeek", COUNT(*) as count
        FROM appointments a
        INNER JOIN calendars c ON c.id = a."calendarId"
        INNER JOIN calendar_members cm ON cm."calendarId" = c.id
        WHERE c."organizationId" = $1 AND cm."userId" = $2
        ${dateFilter}
        GROUP BY EXTRACT(DOW FROM a."createdAt")
        ORDER BY count DESC`,
        queryParams,
      ),
    ]);

    const totalCalendarCount = calendarBreakdown.reduce((sum, c) => sum + Number(c.count), 0);
    const calendarBreakdownData: CalendarBreakdownItemDto[] = calendarBreakdown.map((c) => ({
      calendarId: c.calendarId,
      calendarName: c.calendarName,
      calendarColor: c.calendarColor,
      count: Number(c.count) || 0,
      percentage:
        totalCalendarCount > 0
          ? Math.round((Number(c.count) / totalCalendarCount) * 10000) / 100
          : 0,
    }));

    const dayNamesStartingMonday = [
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ];
    const dayIndexOrder = [1, 2, 3, 4, 5, 6, 0];
    const totalPeakDaysCount = peakDays.reduce((sum, d) => sum + Number(d.count), 0);
    const peakDaysMap = new Map(peakDays.map((d) => [Number(d.dayOfWeek), Number(d.count) || 0]));
    const peakDaysData: PeakDayItemDto[] = dayIndexOrder.map((dayOfWeek, idx) => {
      const count = peakDaysMap.get(dayOfWeek) || 0;
      return {
        dayOfWeek,
        dayName: dayNamesStartingMonday[idx],
        count,
        percentage:
          totalPeakDaysCount > 0 ? Math.round((count / totalPeakDaysCount) * 10000) / 100 : 0,
      };
    });

    return {
      period,
      calendarBreakdown: calendarBreakdownData,
      peakDays: peakDaysData,
    };
  }

  async getQuotasStats(organizationId: string, userId: string): Promise<QuotasStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;

    const [quota, resourceCounts] = await Promise.all([
      this.organizationQuotaService.getQuota(organizationId),
      manager.query<
        Array<{
          calendars: string;
          forms: string;
          members: string;
        }>
      >(
        `SELECT
          (SELECT COUNT(DISTINCT cm."calendarId")
           FROM calendar_members cm
           INNER JOIN calendars c ON c.id = cm."calendarId"
           WHERE c."organizationId" = $1 AND cm."userId" = $2) as calendars,
          (SELECT COUNT(DISTINCT fm."formId")
           FROM form_members fm
           INNER JOIN forms f ON f.id = fm."formId"
           WHERE f."organizationId" = $1 AND fm."userId" = $2) as forms,
          (SELECT COUNT(*) FROM memberships m
           WHERE m."organizationId" = $1 AND m."deletedAt" IS NULL) as members`,
        [organizationId, userId],
      ),
    ]);

    const resourceData = resourceCounts[0] || { calendars: '0', forms: '0', members: '0' };

    const isQuotaActive = quota?.isActive === true;

    return {
      calendars: {
        used: Number(resourceData.calendars) || 0,
        limit: isQuotaActive ? quota.maxCalendars : null,
      },
      forms: {
        used: Number(resourceData.forms) || 0,
        limit: isQuotaActive ? quota.maxForms : null,
      },
      members: {
        used: Number(resourceData.members) || 0,
        limit: isQuotaActive ? quota.maxUsers : null,
      },
    };
  }

  async getUpcomingStats(
    organizationId: string,
    userId: string,
    limit: number = 5,
  ): Promise<UpcomingStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;

    const upcomingAppointments = await manager.query<UpcomingAppointmentDto[]>(
      `SELECT
        a.id,
        a.start,
        a."end" as "end",
        a.status,
        a."attendeeInfo" as "attendeeInfo",
        c.id as "calendarId",
        c.name as "calendarName",
        a."createdAt" as "createdAt",
        a."confirmedAt" as "confirmedAt"
      FROM appointments a
      INNER JOIN calendars c ON c.id = a."calendarId"
      INNER JOIN calendar_members cm ON cm."calendarId" = c.id
      WHERE c."organizationId" = $1 AND cm."userId" = $2
      AND a.start >= NOW()
      AND a.status != 'cancelled'
      ORDER BY a.start ASC
      LIMIT $3`,
      [organizationId, userId, limit],
    );

    return { appointments: upcomingAppointments };
  }

  async getActivityStats(
    organizationId: string,
    userId: string,
    limit: number = 5,
  ): Promise<ActivityStatsResponseDto> {
    await this.verifyOrganization(organizationId);
    const manager = this.organizationRepository.manager;

    const recentActivity = await manager.query<RecentActivityItemDto[]>(
      `SELECT
        al.id,
        al."eventType" as "eventType",
        al."resourceType" as "resourceType",
        al.status,
        al."createdAt" as "createdAt",
        al."resourceName" as "resourceName"
      FROM audit_logs al
      WHERE al."actorId" = $1
      AND al."resourceType" IN ('appointment', 'calendar', 'form')
      AND al."deletedAt" IS NULL
      AND (
        (al."resourceType" = 'calendar' AND EXISTS (
          SELECT 1 FROM calendars c WHERE c.id::text = al."resourceId" AND c."organizationId" = $2
        ))
        OR (al."resourceType" = 'form' AND EXISTS (
          SELECT 1 FROM forms f WHERE f.id::text = al."resourceId" AND f."organizationId" = $2
        ))
        OR (al."resourceType" = 'appointment' AND EXISTS (
          SELECT 1 FROM appointments a
          INNER JOIN calendars c ON c.id = a."calendarId"
          WHERE a.id::text = al."resourceId" AND c."organizationId" = $2
        ))
      )
      ORDER BY al."createdAt" DESC
      LIMIT $3`,
      [userId, organizationId, limit],
    );

    return { activity: recentActivity };
  }
}
