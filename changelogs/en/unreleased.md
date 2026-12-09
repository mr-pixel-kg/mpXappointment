## [Unreleased]

### Added

- Platform admins can sign in as another user from the admin user list or user detail page to see and do exactly what that user can. The impersonation ends after one hour at the latest, a banner shows who is impersonating and lets the admin switch back, and every action is recorded in the audit log with the admin as impersonator. Admin accounts cannot be impersonated, and impersonation sessions do not appear in the user's own session list.

### Changed

### Fixed

- The dashboard no longer logs you out when the API is briefly unreachable, for example while it restarts. It keeps the session, shows a reconnecting screen and continues as soon as the API responds again. You are only logged out when the server actually rejects the session.
- Logging out now also ends the session on the server.

### Removed
