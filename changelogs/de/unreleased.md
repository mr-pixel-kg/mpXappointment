## [Unreleased]

### Neu

### Geändert

- Ist ein verbundener externer Kalender beim Bestätigen einer Buchung nicht erreichbar, wird die Buchung jetzt mit dem Hinweis „Bitte erneut versuchen“ abgelehnt statt angenommen. Bisher wurde eine Verbindungsstörung als „kein Konflikt“ gewertet, sodass ein in Outlook oder Google Kalender bereits belegter Termin doppelt gebucht werden konnte.

### Behoben

- Eine vorübergehende Störung beim Abrufen eines verbundenen Kalenderkontos wird nicht mehr als „kein Kalender verbunden“ gewertet. Bisher konnte eine solche Störung dazu führen, dass belegte Zeiten aus Outlook oder Google Kalender vollständig ignoriert und besetzte Zeitfenster als frei angeboten wurden.
- Zeitfenster am letzten Tag des gewählten Zeitraums berücksichtigen jetzt Ereignisse aus externen Kalendern. Bisher wurde der letzte Tag ohne seine Outlook- oder Google-Kalender-Ereignisse geprüft, sodass belegte Zeiten an diesem Tag weiterhin als buchbar angeboten werden konnten.
- Buchungsschritte mit langem Buchungszeitraum laden jetzt alle Zeitfenster. Zeiträume über 31 Tage konnten bisher nicht geladen werden und zeigten eine allgemeine Fehlermeldung; sie werden nun in mehreren Teilen abgerufen, sodass Einstellungen wie 90 oder 200 Tage wie konfiguriert funktionieren.
- Ist einer der verbundenen Kalenderdienste nicht erreichbar, werden die belegten Zeiten der übrigen Dienste weiterhin berücksichtigt. Bisher verwarf ein einzelner ausgefallener Dienst die Ergebnisse aller anderen.
- Der Microsoft-Kalender wird jetzt in kleineren Zeitabschnitten abgefragt, sodass lange Buchungszeiträume nicht mehr an die Abfragegrenzen von Microsoft stoßen.
- Weist Microsoft eine Anfrage wegen zu vieler Abfragen vorübergehend ab, wird sie jetzt nach kurzer Wartezeit automatisch wiederholt, statt fehlzuschlagen.
- Der Microsoft-Kalender liefert bei sehr vollen Kalendern keine unvollständige Ereignisliste mehr zurück. Fehlende Ereignisse konnten bisher belegte Zeiten als buchbar erscheinen lassen.

### Entfernt
