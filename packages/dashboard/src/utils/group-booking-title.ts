import type { GroupBookingTitleMode } from '@/types';

export function formatCalendarNameList(names: string[], locale: string): string {
  const filtered = names.filter((name) => name.trim().length > 0);
  if (filtered.length === 0) return '';
  try {
    return new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(filtered);
  } catch {
    return filtered.join(', ');
  }
}

export function resolveGroupBookingTitle(
  options: { titleMode: GroupBookingTitleMode; customTitle: string | null | undefined },
  calendarNames: string[],
  locale: string,
): string {
  const customTitle = options.customTitle?.trim();
  if (options.titleMode === 'custom' && customTitle) return customTitle;
  return formatCalendarNameList(calendarNames, locale);
}
