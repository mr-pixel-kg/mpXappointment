## [Unreleased]

### Neu

- Neue Buchungsregeln (Scheduling Policy) für Kalender. Sie können jetzt pro Kalender festlegen: eine Pufferzeit vor und nach jedem Termin, eine Mindest-Vorlaufzeit bis zur Buchung, wie weit im Voraus gebucht werden darf (Buchungshorizont), ob Teilnehmer ihre eigene Buchung selbst stornieren dürfen und wie kurz vor Beginn eine Selbst-Stornierung noch möglich ist.
- Buchungsformulare können die Buchungsregeln des Kalenders jetzt einzeln überschreiben. Jede Regel kann entweder den Kalender-Standard übernehmen oder einen eigenen Wert verwenden – so kann ein Kalender Formulare mit unterschiedlichen Puffern, Vorlaufzeiten oder Stornoregeln anbieten. Die Überschreibungen finden Sie in einem aufklappbaren Bereich „Buchungsregeln überschreiben“ in den Dialogen zum Anhängen und Bearbeiten von Formularen.

### Geändert

- Stornierungslinks berücksichtigen jetzt überall die Buchungsregeln. Wenn die Selbst-Stornierung deaktiviert ist, erscheint der Stornieren-Button nicht mehr in Bestätigungs- und Buchungs-E-Mails, und der Stornierungslink entfällt in Kalender- und Discord-Benachrichtigungen. Bisher konnten diese Links auch dann angezeigt werden, wenn eine Stornierung gar nicht erlaubt war.

### Behoben

- Fehler behoben, bei dem buchbare Zeitslots durch das Zusammenspiel von Verfügbarkeits-Ausnahmen und den neuen Buchungsregeln falsch berechnet wurden. Slots, die durch eine Sperrzeit blockiert sein sollten, konnten in Einzelfällen durchrutschen; buchbare Zeiten werden jetzt einheitlich gefiltert.

### Entfernt
