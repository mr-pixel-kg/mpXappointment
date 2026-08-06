import { CALENDAR_VIEW_MAX_CHUNK_DAYS, chunkDateRange } from './date-range-chunker';

const DAY_IN_MS = 86_400_000;

function daysApart(start: Date, end: Date): number {
  return (end.getTime() - start.getTime()) / DAY_IN_MS;
}

describe('chunkDateRange', () => {
  const start = new Date('2026-03-01T00:00:00.000Z');

  it('returns a single chunk when the range fits within the limit', () => {
    const end = new Date(start.getTime() + 10 * DAY_IN_MS);

    expect(chunkDateRange(start, end, 60)).toEqual([{ start, end }]);
  });

  it('splits an exact multiple of the limit without a trailing empty chunk', () => {
    const end = new Date(start.getTime() + 120 * DAY_IN_MS);

    const chunks = chunkDateRange(start, end, 60);

    expect(chunks).toHaveLength(2);
    expect(chunks.every((chunk) => daysApart(chunk.start, chunk.end) === 60)).toBe(true);
  });

  it('keeps the remainder in a final shorter chunk', () => {
    const end = new Date(start.getTime() + 145 * DAY_IN_MS);

    const chunks = chunkDateRange(start, end, 60);

    expect(chunks).toHaveLength(3);
    expect(daysApart(chunks[2].start, chunks[2].end)).toBe(25);
  });

  it('produces contiguous half-open chunks covering the whole range', () => {
    const end = new Date(start.getTime() + 200 * DAY_IN_MS);

    const chunks = chunkDateRange(start, end, 60);

    expect(chunks[0].start).toEqual(start);
    expect(chunks[chunks.length - 1].end).toEqual(end);
    chunks.slice(1).forEach((chunk, index) => {
      expect(chunk.start.getTime()).toBe(chunks[index].end.getTime());
    });
  });

  it('never exceeds the requested chunk size', () => {
    const end = new Date(start.getTime() + 731 * DAY_IN_MS);

    const chunks = chunkDateRange(start, end, CALENDAR_VIEW_MAX_CHUNK_DAYS);

    expect(
      chunks.every((chunk) => daysApart(chunk.start, chunk.end) <= CALENDAR_VIEW_MAX_CHUNK_DAYS),
    ).toBe(true);
  });

  it('returns an empty list when the range is empty or inverted', () => {
    expect(chunkDateRange(start, start, 60)).toEqual([]);
    expect(chunkDateRange(start, new Date(start.getTime() - DAY_IN_MS), 60)).toEqual([]);
  });

  it('returns an empty list for invalid dates or a non-positive chunk size', () => {
    const end = new Date(start.getTime() + DAY_IN_MS);

    expect(chunkDateRange(new Date('nope'), end, 60)).toEqual([]);
    expect(chunkDateRange(start, new Date('nope'), 60)).toEqual([]);
    expect(chunkDateRange(start, end, 0)).toEqual([]);
    expect(chunkDateRange(start, end, -5)).toEqual([]);
  });
});
