## [Unreleased]

### Added

- Group booking links: pick a form from one of your calendars plus other calendars in your organization, and share one link that only offers times when everyone is free, taking schedules, existing appointments, blocked times and connected Outlook or Google calendars into account. The link stays bookable until its creator deletes it.
- Group booking links are listed at the top of the calendars page, where you create them in three steps: host calendar and form, the other calendars, and how the booking page presents the group. People in the chosen calendars can see and copy the link, and only its creator and organization owners or admins can change or delete it. The booking page shows the group's avatars and a title such as "Booking with Anna and Ben", or a title of your own.
- Appointments booked through a group booking link are marked as a group in the dashboard, list everyone in the group with their status, and can only be confirmed from the host's calendar.
- A booking through a group booking link creates the appointment in every chosen calendar at once. Confirming or cancelling it, from the email links or the dashboard, applies to the whole group, and the owners of every calendar in the group are notified.
- Group bookings appear in Outlook and Google Calendar as one event in the host's calendar, with a single meeting link, and every other person in the group is invited to it. The event title and description name the group, and calendar event titles can use the new {groupTitle} variable. If the host has no calendar connected, each person gets the appointment in their own connected calendar, without the customer being invited.

### Changed

- Booking, confirmation and cancellation emails are now sent after the appointment has been synced to the connected Outlook or Google calendar, so they can include the meeting link. If the sync keeps failing, the emails go out after the third attempt anyway.
- Calendar addresses can no longer be set to g, embed, confirm or cancel, because the booking page uses those for its own pages. Existing calendars keep their address, and a calendar named like one of them gets a numbered address such as g-1.

### Fixed

- Two people booking the same slot at the same moment can no longer both succeed. The second booking is rejected as no longer available.
- Appointments are now reliably synced to Outlook and Google Calendar. A sync that fails, for example because the calendar provider is briefly unavailable or the API restarts, is retried automatically instead of being lost, and retries never create a duplicate calendar event.
- Confirming or cancelling an appointment no longer sends emails or calendar updates when the change itself could not be saved.
- The booking page and the booking check now apply buffer times the same way. Before, a slot shown as free could be rejected when booking (or the other way round) if a calendar had different buffers before and after appointments.
- Outlook and Google calendar connections no longer lose stored sign-in data when several syncs refresh access at the same time.
- The browser tab of the confirmation and cancellation pages showed a placeholder instead of the site name.

### Removed
