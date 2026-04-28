## [Unreleased]

### Neu

- Impressum-Block in allen Transaktions-E-Mails: Firmenname, Anschrift, Geschäftsinhaber, Handelsregister, USt-IdNr., Telefon, E-Mail (mailto-Link) und Datenschutz-Link werden jetzt im Footer ausgegeben (TMG/DDG-konform). Werte über neue `API_MAIL_LEGAL_*`-Umgebungsvariablen konfigurierbar; nicht gesetzte Felder werden ausgeblendet.
- Geteilte `EmailFooter`-Komponente und Footer-Übersetzungen (`impressumHeading`, `privacyLinkLabel`, `ownerLabel`, `phoneLabel`, `emailLabel`) für DE und EN.

### Geändert

- Footer-Markup wurde aus allen 10 E-Mail-Templates entfernt und in eine zentrale `EmailFooter`-Komponente überführt.

### Behoben

### Entfernt
