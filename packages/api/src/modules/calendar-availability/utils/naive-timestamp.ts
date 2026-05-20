const pad = (n: number) => String(n).padStart(2, '0');

export function naiveTimestampString(value: Date | string): string {
  if (typeof value === 'string') return value;
  return (
    value.getFullYear() +
    '-' +
    pad(value.getMonth() + 1) +
    '-' +
    pad(value.getDate()) +
    'T' +
    pad(value.getHours()) +
    ':' +
    pad(value.getMinutes()) +
    ':' +
    pad(value.getSeconds())
  );
}
