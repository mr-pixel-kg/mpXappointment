export function useFormatters() {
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

  function formatTime(date: Date | string): string {
    const d = new Date(date);
    return d.toLocaleTimeString(locale.value, {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return { formatDate, formatTime };
}
