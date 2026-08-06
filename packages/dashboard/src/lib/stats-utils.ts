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

export function getStatusClasses(status: string): string {
  const classes: Record<string, string> = {
    confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    cancelled: 'bg-red-50 text-red-600 border-red-200',
  };
  return classes[status] || 'bg-muted text-muted-foreground border-border';
}

export function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDate(isoString: string): string {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(isoString)
    ? new Date(`${isoString}T00:00:00`)
    : new Date(isoString);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatRelativeTime(isoString: string): string {
  const now = new Date();
  const date = new Date(isoString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export function getEventStyle(eventType: string): { icon: string; classes: string } {
  const styles: Record<string, { icon: string; classes: string }> = {
    'appointment.created': { icon: '+', classes: 'bg-blue-50 text-blue-600' },
    'appointment.confirmed': { icon: '\u2713', classes: 'bg-emerald-50 text-emerald-600' },
    'appointment.cancelled': { icon: '\u00d7', classes: 'bg-red-50 text-red-500' },
    'calendar.updated': { icon: '\u21bb', classes: 'bg-violet-50 text-violet-600' },
    'calendar.created': { icon: '+', classes: 'bg-violet-50 text-violet-600' },
    'form.created': { icon: '\u25a1', classes: 'bg-amber-50 text-amber-600' },
    'form.updated': { icon: '\u21bb', classes: 'bg-amber-50 text-amber-600' },
    'member.added': { icon: '+', classes: 'bg-teal-50 text-teal-600' },
    'member.removed': { icon: '\u2212', classes: 'bg-red-50 text-red-500' },
  };
  return styles[eventType] || { icon: '\u2022', classes: 'bg-muted text-muted-foreground' };
}

export function formatEventType(eventType: string): string {
  return eventType.replace('.', ' \u203a ');
}

export function getQuotaPercent(used: number, limit: number | null): number | null {
  return limit ? (used / limit) * 100 : null;
}

export function isQuotaWarning(used: number, limit: number | null): boolean {
  const percent = getQuotaPercent(used, limit);
  return percent !== null && percent > 80;
}
