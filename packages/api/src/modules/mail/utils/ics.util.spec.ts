import { generateIcsContent, generateIcsAttachment, type IcsEventData } from './ics.util';

describe('ICS Utility', () => {
  const baseEvent: IcsEventData = {
    uid: '550e8400-e29b-41d4-a716-446655440000',
    start: new Date('2026-03-15T10:00:00Z'),
    end: new Date('2026-03-15T11:00:00Z'),
    summary: 'Test Calendar',
    timezone: 'UTC',
    status: 'confirmed',
    sequence: 0,
  };

  describe('generateIcsContent', () => {
    it('should produce valid VCALENDAR structure', () => {
      const content = generateIcsContent(baseEvent);

      expect(content).toContain('BEGIN:VCALENDAR');
      expect(content).toContain('END:VCALENDAR');
      expect(content).toContain('BEGIN:VEVENT');
      expect(content).toContain('END:VEVENT');
      expect(content).toContain('VERSION:2.0');
      expect(content).toContain('PRODID:-//mpXappointment//EN');
      expect(content).toContain('CALSCALE:GREGORIAN');
    });

    it('should use METHOD:REQUEST for confirmed events', () => {
      const content = generateIcsContent({ ...baseEvent, status: 'confirmed' });
      expect(content).toContain('METHOD:REQUEST');
      expect(content).toContain('STATUS:CONFIRMED');
    });

    it('should use METHOD:REQUEST for tentative events', () => {
      const content = generateIcsContent({ ...baseEvent, status: 'tentative' });
      expect(content).toContain('METHOD:REQUEST');
      expect(content).toContain('STATUS:TENTATIVE');
    });

    it('should use METHOD:CANCEL for cancelled events', () => {
      const content = generateIcsContent({ ...baseEvent, status: 'cancelled' });
      expect(content).toContain('METHOD:CANCEL');
      expect(content).toContain('STATUS:CANCELLED');
    });

    it('should include stable UID from appointment id', () => {
      const content = generateIcsContent(baseEvent);
      expect(content).toContain('UID:550e8400-e29b-41d4-a716-446655440000@mpxappointment');
    });

    it('should format dates with timezone', () => {
      const event: IcsEventData = {
        ...baseEvent,
        timezone: 'Europe/Berlin',
        start: new Date('2026-03-15T10:00:00Z'),
        end: new Date('2026-03-15T11:00:00Z'),
      };
      const content = generateIcsContent(event);
      expect(content).toContain('DTSTART;TZID=Europe/Berlin:');
      expect(content).toContain('DTEND;TZID=Europe/Berlin:');
    });

    it('should emit VALUE=DATE lines for all-day events', () => {
      const content = generateIcsContent({
        ...baseEvent,
        timezone: 'Europe/Berlin',
        allDay: { startDate: '2025-12-25', endDate: '2025-12-27' },
      });

      expect(content).toContain('DTSTART;VALUE=DATE:20251225');
      expect(content).toContain('DTEND;VALUE=DATE:20251227');
    });

    it('should not emit TZID on all-day date lines', () => {
      const content = generateIcsContent({
        ...baseEvent,
        timezone: 'Europe/Berlin',
        allDay: { startDate: '2025-12-25', endDate: '2025-12-27' },
      });

      const lines = content.split('\r\n').filter((line) => /^DT(START|END)/.test(line));

      expect(lines).toHaveLength(2);
      for (const line of lines) {
        expect(line).not.toContain('TZID');
      }
    });

    it('should pass the exclusive endDate through without adjustment', () => {
      const content = generateIcsContent({
        ...baseEvent,
        allDay: { startDate: '2026-01-31', endDate: '2026-02-01' },
      });

      expect(content).toContain('DTSTART;VALUE=DATE:20260131');
      expect(content).toContain('DTEND;VALUE=DATE:20260201');
      expect(content).not.toContain('20260202');
      expect(content).not.toContain('20260130');
    });

    it('should keep timed formatting when allDay is absent', () => {
      const content = generateIcsContent({ ...baseEvent, timezone: 'Europe/Berlin' });

      expect(content).toContain('DTSTART;TZID=Europe/Berlin:');
      expect(content).not.toContain('VALUE=DATE');
    });

    it('should include sequence number', () => {
      const content = generateIcsContent({ ...baseEvent, sequence: 2 });
      expect(content).toContain('SEQUENCE:2');
    });

    it('should include attendee when provided', () => {
      const content = generateIcsContent({
        ...baseEvent,
        attendee: { name: 'John Doe', email: 'john@example.com' },
      });
      expect(content).toContain('ATTENDEE;CN=John Doe;RSVP=TRUE:mailto:john@example.com');
    });

    it('should include organizer when provided', () => {
      const content = generateIcsContent({
        ...baseEvent,
        organizer: { name: 'Admin', email: 'admin@example.com' },
      });
      expect(content).toContain('ORGANIZER;CN=Admin:mailto:admin@example.com');
    });

    it('should include description when provided', () => {
      const content = generateIcsContent({
        ...baseEvent,
        description: 'A test description',
      });
      expect(content).toContain('DESCRIPTION:A test description');
    });

    it('should not include optional fields when not provided', () => {
      const content = generateIcsContent(baseEvent);
      expect(content).not.toContain('ATTENDEE');
      expect(content).not.toContain('ORGANIZER');
      expect(content).not.toContain('DESCRIPTION');
    });

    it('should escape special characters in text fields', () => {
      const content = generateIcsContent({
        ...baseEvent,
        summary: 'Meeting; with, special\\chars\nnewline',
      });
      expect(content).toContain('SUMMARY:Meeting\\; with\\, special\\\\chars\\nnewline');
    });

    it('should use CRLF line endings', () => {
      const content = generateIcsContent(baseEvent);
      expect(content).toContain('\r\n');
      expect(content.endsWith('\r\n')).toBe(true);
    });
  });

  describe('generateIcsAttachment', () => {
    it('should return base64-encoded content', () => {
      const attachment = generateIcsAttachment(baseEvent);
      const decoded = Buffer.from(attachment.content, 'base64').toString('utf-8');
      expect(decoded).toContain('BEGIN:VCALENDAR');
    });

    it('should set correct filename', () => {
      const attachment = generateIcsAttachment(baseEvent);
      expect(attachment.filename).toBe('appointment.ics');
    });

    it('should set correct content type with METHOD for confirmed', () => {
      const attachment = generateIcsAttachment({ ...baseEvent, status: 'confirmed' });
      expect(attachment.contentType).toBe('text/calendar; method=REQUEST');
    });

    it('should set correct content type with METHOD for cancelled', () => {
      const attachment = generateIcsAttachment({ ...baseEvent, status: 'cancelled' });
      expect(attachment.contentType).toBe('text/calendar; method=CANCEL');
    });

    it('should set encoding to base64', () => {
      const attachment = generateIcsAttachment(baseEvent);
      expect(attachment.encoding).toBe('base64');
    });
  });
});
