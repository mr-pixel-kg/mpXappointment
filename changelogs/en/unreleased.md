## [Unreleased]

### Added

- Legal/Impressum block in all transactional emails: company name, address, owner, commercial register, VAT ID, phone, email (mailto link) and privacy policy link are now rendered in the footer (TMG/DDG compliant). Values are configurable via new `API_MAIL_LEGAL_*` environment variables; any field that is not set is hidden.
- Shared `EmailFooter` component and footer translations (`impressumHeading`, `privacyLinkLabel`, `ownerLabel`, `phoneLabel`, `emailLabel`) for DE and EN.

### Changed

- Footer markup was removed from all 10 email templates and consolidated into a single `EmailFooter` component.

### Fixed

### Removed
