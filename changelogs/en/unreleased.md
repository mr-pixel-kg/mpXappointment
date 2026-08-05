## [Unreleased]

### Added

- New "Select Time Period" form step that lets customers book a whole date range instead of a single time slot — choose a calendar unit (week, month or year), a fixed length in days, or a free range with minimum and maximum days.
- The time period calendar highlights a bookable range as one connected block on hover and selection, and any day inside a range can be clicked to book it.
- Emails now show a date range for multi-day bookings instead of a single date.
- The summary step now shows the booked period and the number of days for multi-day bookings.
- New "Availability Blocking" settings for the Microsoft Calendar plugin: choose which Outlook statuses ("Busy", "Tentative", "Out of Office", "Working Elsewhere", "Free") block booking slots.
- Microsoft Calendar can optionally block all-day events and events that were cancelled in Outlook.
- New buffer setting for Microsoft Calendar that blocks extra time before and after each Outlook event, for example for travel or preparation.
- Microsoft Calendar availability blocking can now be switched off separately from appointment sync.

### Changed

- Events cancelled in Outlook no longer block booking slots by default. Enable "Block Cancelled Events" to restore the previous behaviour.
- All-day Outlook events no longer block the entire day by default. Enable "Block All-Day Events" to restore the previous behaviour.

### Fixed

- Microsoft Calendar now checks availability against the calendar selected in the plugin settings. Previously it always used every calendar of the connected account, so unrelated calendars could block booking slots.
- Microsoft Calendar no longer misses events on calendars with a large number of entries in the requested period.
- Saving a calendar no longer resets its time zone to "UTC". Changing any setting, such as the name or colour, kept the time zone only if it was re-sent with the change.
- Saving a calendar or a form no longer resets its visibility to "Private" when visibility is not part of the change.

### Removed
