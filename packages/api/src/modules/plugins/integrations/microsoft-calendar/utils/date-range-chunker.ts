export const CALENDAR_VIEW_MAX_CHUNK_DAYS = 60;

const DAY_IN_MS = 86_400_000;

export interface DateRangeChunk {
  start: Date;
  end: Date;
}

export function chunkDateRange(
  start: Date,
  end: Date,
  maxDays: number = CALENDAR_VIEW_MAX_CHUNK_DAYS,
): DateRangeChunk[] {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  if (end <= start) return [];
  if (!Number.isFinite(maxDays) || maxDays <= 0) return [];

  const chunkMs = maxDays * DAY_IN_MS;
  const chunks: DateRangeChunk[] = [];

  let cursor = start.getTime();
  const endMs = end.getTime();

  while (cursor < endMs) {
    const next = Math.min(cursor + chunkMs, endMs);
    chunks.push({ start: new Date(cursor), end: new Date(next) });
    cursor = next;
  }

  return chunks;
}
