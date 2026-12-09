const FALLBACK_CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export function getCalendarColor(color: string | null, index: number): string {
  return color || FALLBACK_CHART_COLORS[index % FALLBACK_CHART_COLORS.length] || 'var(--chart-1)';
}

export function getQuotaPercent(used: number, limit: number | null): number | null {
  return limit ? (used / limit) * 100 : null;
}

export function isQuotaWarning(used: number, limit: number | null): boolean {
  const percent = getQuotaPercent(used, limit);
  return percent !== null && percent > 80;
}
