## [Unreleased]

### Added

- Old booking links keep working after renaming an organization, calendar, booking form or form: the previous link redirects permanently to the new one, including embeds. Renaming a form also renames the booking forms that still use its slug, in every calendar where the new slug is free. A new organization, calendar or form that reuses an old slug takes the link over from the redirect. Platform admins can review these redirects and add aliases for a whole organization, a calendar, a booking form in one calendar or a form in every calendar from the organization and calendar pages in the admin area.
- Platform admins can sign in as another user from the admin user list or user detail page to see and do exactly what that user can. The impersonation ends after one hour at the latest, a banner shows who is impersonating and lets the admin switch back, and every action is recorded in the audit log with the admin as impersonator. Admin accounts cannot be impersonated, and impersonation sessions do not appear in the user's own session list.

### Changed

### Fixed

- The dashboard no longer logs you out when the API is briefly unreachable, for example while it restarts. It keeps the session, shows a reconnecting screen and continues as soon as the API responds again. You are only logged out when the server actually rejects the session.
- Logging out now also ends the session on the server.

### Removed
