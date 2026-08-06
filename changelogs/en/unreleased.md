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
- New "Treat 'Free' Events As Available" setting for the Microsoft Calendar plugin: events marked as "Free" in Outlook can now open bookable time, exactly like an availability exception in mpXappointment. This also works on days outside your weekly working hours, so you can open extra availability straight from Outlook. All-day "Free" events open the whole day and can be excluded with a separate setting. Blocking exceptions and overlapping "Busy" events still win, and the setting is switched off by default.
- Bookings that cover whole days are now recognised as all-day appointments automatically, and are shown as "All day" instead of a "00:00 - 00:00" time range in emails, on the confirmation page and in the dashboard.
- Availability exceptions can now be saved as real all-day entries. The exception editor keeps working the same way — switch on "All day" and pick a single day or a date range.
- Appointment lists and the dashboard overview now show the number of days for multi-day all-day appointments.
- The dashboard now notices when a new version has been released and shows a message with a "Reload" button. The message stays until you act on it, and reloading keeps you on the page you were working on. Until now an open dashboard kept running the old version until it was reloaded by hand.

### Changed

- Events cancelled in Outlook no longer block booking slots by default. Enable "Block Cancelled Events" to restore the previous behaviour.
- All-day Outlook events no longer block the entire day by default. Enable "Block All-Day Events" to restore the previous behaviour.
- All-day appointments now appear in the all-day row at the top of the dashboard calendar instead of as a block running through the day.

### Fixed

- Microsoft Calendar now checks availability against the calendar selected in the plugin settings. Previously it always used every calendar of the connected account, so unrelated calendars could block booking slots.
- Microsoft Calendar no longer misses events on calendars with a large number of entries in the requested period.
- Saving a calendar no longer resets its time zone to "UTC". Changing any setting, such as the name or colour, kept the time zone only if it was re-sent with the change.
- Saving a calendar or a form no longer resets its visibility to "Private" when visibility is not part of the change.
- Calendar files attached to confirmation emails now import all-day bookings as proper all-day entries in Outlook, Apple Calendar and Google Calendar. Previously they were added as a timed block that ran into the following day.
- All-day bookings synced to Google Calendar and Outlook are now created as native all-day events instead of timed events starting at midnight.
- Emails for multi-day all-day bookings no longer show one day too many in the date range.
- The list of availability exceptions no longer stays empty when an all-day exception exists.
- All-day availability exceptions now stay under "Upcoming" until their last day has passed, instead of being listed as past too early.
- Editing an all-day availability exception now saves the change instead of silently discarding it.
- Appointment notifications in Discord, Google Calendar and Outlook now show "All day" and the number of days for all-day bookings, instead of "00:00 - 00:00" and a duration in minutes.
- Calendars in time zones behind UTC, such as those in North and South America, no longer offer the previous day's opening hours. A calendar open on Monday could show Sunday's hours — or no times at all — for the requested day.
- Blocked days no longer show bookable times when a single day is viewed. The times were offered but every booking attempt was refused, because the block was ignored when looking at just that one day.
- The dashboard no longer fails to load with a blank page after a new version has been released. The browser could hold on to an outdated page that pointed at files which no longer existed.

### Removed
