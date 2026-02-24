import { i18n } from '@/i18n';

interface I18nGlobal {
  t: (key: string, params?: Record<string, unknown>) => string;
  locale: { value: string };
}

export function formatRelativeTime(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const global = i18n.global as unknown as I18nGlobal;
  const t = global.t.bind(global);

  const nowMs = Date.now();
  const thenMs = date.getTime();
  const diffSec = Math.floor((nowMs - thenMs) / 1000);

  if (diffSec < 0) {
    return formatFutureTime(-diffSec, t, date, global.locale.value);
  }

  if (diffSec < 60) return t('time.justNow');

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return diffMin === 1
      ? t('time.minuteAgo', { count: diffMin })
      : t('time.minutesAgo', { count: diffMin });
  }

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return diffHour === 1
      ? t('time.hourAgo', { count: diffHour })
      : t('time.hoursAgo', { count: diffHour });
  }

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) {
    return diffDay === 1
      ? t('time.dayAgo', { count: diffDay })
      : t('time.daysAgo', { count: diffDay });
  }

  if (diffDay < 30) {
    const weeks = Math.floor(diffDay / 7);
    return weeks === 1 ? t('time.weekAgo', { count: weeks }) : t('time.weeksAgo', { count: weeks });
  }

  return date.toLocaleDateString(global.locale.value, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function formatFutureTime(
  absDiffSec: number,
  t: (key: string, params?: Record<string, unknown>) => string,
  date: Date,
  locale: string,
): string {
  if (absDiffSec < 60) return t('time.justNow');

  const diffMin = Math.floor(absDiffSec / 60);
  if (diffMin < 60) {
    return diffMin === 1
      ? t('time.inMinute', { count: diffMin })
      : t('time.inMinutes', { count: diffMin });
  }

  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return diffHour === 1
      ? t('time.inHour', { count: diffHour })
      : t('time.inHours', { count: diffHour });
  }

  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) {
    return diffDay === 1
      ? t('time.inDay', { count: diffDay })
      : t('time.inDays', { count: diffDay });
  }

  if (diffDay < 30) {
    const weeks = Math.floor(diffDay / 7);
    return weeks === 1 ? t('time.inWeek', { count: weeks }) : t('time.inWeeks', { count: weeks });
  }

  return date.toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
