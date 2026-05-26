## [Unreleased]

### Added

- New scheduling policy for calendars. You can now define booking rules per calendar: a buffer time before and after each appointment, a minimum notice period before a booking can be made, how far into the future bookings are allowed (booking horizon), whether attendees may cancel their own bookings, and how close to the start time self-cancellation is still possible.
- Booking forms can now override the calendar's scheduling policy individually. Each rule can either inherit the calendar default or use its own value, so a single calendar can offer forms with different buffers, notice periods, or cancellation rules. The override settings are available in a collapsible "Scheduling overrides" section in the form attach and edit dialogs.

### Changed

- Cancellation links now respect the scheduling policy everywhere. When self-cancellation is turned off, the cancel button no longer appears in confirmation and booking emails, and the cancel link is omitted from calendar and Discord notifications. Previously these links could still show up even when cancellation was not allowed.

### Fixed

- Fixed available booking slots being affected incorrectly when availability exceptions and the new scheduling rules were combined. Slots that should have been blocked by an unavailability could occasionally slip through; bookable times are now filtered consistently.

### Removed
