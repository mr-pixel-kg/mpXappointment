## [Unreleased]

### Neu

- Neuer Formularschritt „Zeitraum auswählen“, mit dem Kundinnen und Kunden einen ganzen Zeitraum statt eines einzelnen Zeitfensters buchen — wahlweise eine Kalendereinheit (Woche, Monat oder Jahr), eine feste Länge in Tagen oder ein freier Zeitraum mit Mindest- und Höchstdauer.
- Der Zeitraumkalender hebt einen buchbaren Zeitraum beim Überfahren und Auswählen als zusammenhängenden Block hervor, und jeder Tag innerhalb eines Zeitraums kann zum Buchen angeklickt werden.
- E-Mails zeigen bei mehrtägigen Buchungen jetzt einen Zeitraum statt eines einzelnen Datums.
- Der Zusammenfassungsschritt zeigt bei mehrtägigen Buchungen den gebuchten Zeitraum und die Anzahl der Tage.
- Neue Einstellungen zur „Verfügbarkeitsblockierung“ im Microsoft-Kalender-Plugin: Sie legen fest, welche Outlook-Status („Beschäftigt“, „Mit Vorbehalt“, „Abwesend“, „Woanders arbeiten“, „Frei“) Buchungszeiten blockieren.
- Der Microsoft-Kalender kann optional ganztägige Ereignisse und in Outlook abgesagte Ereignisse blockieren.
- Neue Puffer-Einstellung für den Microsoft-Kalender, die zusätzliche Zeit vor und nach jedem Outlook-Ereignis blockiert, zum Beispiel für Anfahrt oder Vorbereitung.
- Die Verfügbarkeitsblockierung des Microsoft-Kalenders lässt sich jetzt unabhängig von der Terminsynchronisierung abschalten.

### Geändert

- In Outlook abgesagte Ereignisse blockieren Buchungszeiten standardmäßig nicht mehr. Aktivieren Sie „Abgesagte Ereignisse blockieren“, um das bisherige Verhalten wiederherzustellen.
- Ganztägige Outlook-Ereignisse blockieren standardmäßig nicht mehr den gesamten Tag. Aktivieren Sie „Ganztägige Ereignisse blockieren“, um das bisherige Verhalten wiederherzustellen.

### Behoben

- Der Microsoft-Kalender prüft die Verfügbarkeit jetzt anhand des in den Plugin-Einstellungen ausgewählten Kalenders. Zuvor wurden immer alle Kalender des verbundenen Kontos verwendet, sodass fremde Kalender Buchungszeiten blockieren konnten.
- Der Microsoft-Kalender übersieht bei Kalendern mit sehr vielen Einträgen im abgefragten Zeitraum keine Ereignisse mehr.
- Beim Speichern eines Kalenders wird die Zeitzone nicht mehr auf „UTC“ zurückgesetzt. Beim Ändern einer beliebigen Einstellung, etwa Name oder Farbe, blieb die Zeitzone nur erhalten, wenn sie mit der Änderung erneut gesendet wurde.
- Beim Speichern eines Kalenders oder eines Formulars wird die Sichtbarkeit nicht mehr auf „Privat“ zurückgesetzt, wenn die Sichtbarkeit nicht Teil der Änderung ist.

### Entfernt
