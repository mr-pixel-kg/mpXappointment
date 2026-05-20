import { naiveTimestampString } from './naive-timestamp';

describe('naiveTimestampString', () => {
  it('formats a Date from local components', () => {
    expect(naiveTimestampString(new Date(2030, 0, 7, 9, 0, 0))).toBe('2030-01-07T09:00:00');
  });

  it('zero-pads single-digit fields', () => {
    expect(naiveTimestampString(new Date(2030, 2, 5, 3, 4, 9))).toBe('2030-03-05T03:04:09');
  });

  it('passes strings through unchanged', () => {
    expect(naiveTimestampString('2030-01-07T09:00:00')).toBe('2030-01-07T09:00:00');
  });
});
