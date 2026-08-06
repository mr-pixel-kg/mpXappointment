import { useI18n } from '#imports';

export interface Formatters {
  formatDate: (date: Date | string) => string;
  formatDateShort: (date: Date | string) => string;
  formatDateRange: (start: Date | string, end: Date | string) => string;
  formatAllDayRange: (startDate: string, endDate: string) => string;
  formatTime: (date: Date | string) => string;
  isoToLocalDateString: (isoString: string) => string;
}

export function useFormatters(): Formatters {
  const { locale } = useI18n();

  function formatDate(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleDateString(locale.value, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  function formatDateShort(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleDateString(locale.value, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  }

  function formatAllDayRange(startDate: string, endDate: string): string {
    const lastDate = new Date(`${endDate}T00:00:00`);
    lastDate.setDate(lastDate.getDate() - 1);
    const first = new Date(`${startDate}T00:00:00`);

    if (first.getTime() === lastDate.getTime()) {
      return formatDate(first);
    }

    return formatDateRange(first, lastDate);
  }

  function formatDateRange(start: Date | string, end: Date | string): string {
    const startDate = new Date(start);
    const endDate = new Date(end);
    try {
      return new Intl.DateTimeFormat(locale.value, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).formatRange(startDate, endDate);
    } catch {
      return `${formatDateShort(startDate)} – ${formatDateShort(endDate)}`;
    }
  }

  function formatTime(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleTimeString(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function isoToLocalDateString(isoString: string): string {
    try {
      const date = new Date(isoString);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      return '';
    }
  }

  return {
    formatDate,
    formatDateShort,
    formatDateRange,
    formatAllDayRange,
    formatTime,
    isoToLocalDateString,
  };
}
