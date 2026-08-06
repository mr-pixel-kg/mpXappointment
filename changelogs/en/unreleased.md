## [Unreleased]

### Added

### Changed

- If a connected external calendar cannot be reached while a booking is being confirmed, the booking is now rejected with a "please try again" message instead of being accepted. Previously a connection problem was treated as "no conflict", so a slot that was actually taken in Outlook or Google Calendar could be double-booked.

### Fixed

- A temporary problem while looking up a connected calendar account is no longer treated as "no calendar connected". Previously such a problem could cause busy times from Outlook or Google Calendar to be ignored entirely, so occupied slots were offered as free.
- Time slots on the last day of the selected period now take external calendar events into account. Until now the final day was checked without its Outlook or Google Calendar events, so busy times on that day could still be offered as bookable.
- Booking steps with a long booking period now load all time slots. Periods longer than 31 days previously failed to load and showed a general error message; they are now fetched in several parts, so settings such as 90 or 200 days work as configured.
- If one connected calendar service is unavailable, the busy times of the other services are still applied. Previously a single failing service discarded the results of all others.
- The Microsoft Calendar is now queried in smaller time segments, so long booking periods no longer run into Microsoft's query limits.
- If Microsoft temporarily rejects a request because of too many queries, the request is now repeated automatically after a short wait instead of failing.
- The Microsoft Calendar no longer silently returns an incomplete list of events for very busy calendars. Missing events could previously make busy times appear bookable.

### Removed
