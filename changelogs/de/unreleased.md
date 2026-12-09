## [Unreleased]

### Neu

- Gruppen-Buchungslinks: Wähle ein Formular aus einem deiner Kalender und weitere Kalender deiner Organisation, und teile einen Link, der nur Zeiten anbietet, zu denen alle frei sind. Berücksichtigt werden Arbeitszeiten, bestehende Termine, Blockzeiten und verbundene Outlook- oder Google-Kalender. Der Link bleibt buchbar, bis die Person, die ihn erstellt hat, ihn löscht.
- Gruppen-Buchungslinks stehen oben auf der Kalenderseite und werden dort in drei Schritten angelegt: Kalender und Formular des Gastgebers, die weiteren Kalender und die Darstellung der Gruppe auf der Buchungsseite. Personen in den gewählten Kalendern sehen den Link und können ihn kopieren, ändern oder löschen können ihn nur die Person, die ihn erstellt hat, und Inhaber oder Admins der Organisation. Die Buchungsseite zeigt die Avatare der Gruppe und einen Titel wie „Buchung mit Anna und Ben“ oder einen eigenen Titel.
- Termine aus einem Gruppen-Buchungslink sind im Dashboard als Gruppe gekennzeichnet, zeigen alle Beteiligten mit ihrem Status und lassen sich nur im Kalender des Gastgebers bestätigen.
- Eine Buchung über einen Gruppen-Buchungslink legt den Termin in allen gewählten Kalendern gleichzeitig an. Bestätigen oder Stornieren, ob über die Links in der E-Mail oder im Dashboard, gilt für die ganze Gruppe, und die Verantwortlichen aller Kalender der Gruppe werden benachrichtigt.
- Gruppenbuchungen erscheinen in Outlook und Google Kalender als ein Termin im Kalender der Gastgeberin oder des Gastgebers, mit einem einzigen Meeting-Link, zu dem alle anderen Personen der Gruppe eingeladen werden. Titel und Beschreibung des Termins nennen die Gruppe, und Kalendertitel können die neue Variable {groupTitle} nutzen. Ist beim Gastgeber kein Kalender verbunden, bekommt jede Person den Termin in ihrem eigenen verbundenen Kalender, ohne dass die Kundin oder der Kunde eingeladen wird.

### Geändert

- Buchungs-, Bestätigungs- und Stornierungs-E-Mails werden jetzt erst verschickt, nachdem der Termin mit dem verbundenen Outlook- oder Google-Kalender synchronisiert wurde, damit sie den Meeting-Link enthalten können. Schlägt die Synchronisierung wiederholt fehl, gehen die E-Mails nach dem dritten Versuch trotzdem raus.
- Kalenderadressen können nicht mehr g, embed, confirm oder cancel lauten, weil die Buchungsseite diese für eigene Seiten nutzt. Bestehende Kalender behalten ihre Adresse, und ein so benannter Kalender bekommt eine nummerierte Adresse wie g-1.

### Behoben

- Buchen zwei Personen im selben Moment denselben Termin, kann nicht mehr beides gelingen. Die zweite Buchung wird als nicht mehr verfügbar abgelehnt.
- Termine werden jetzt zuverlässig mit Outlook und Google Kalender synchronisiert. Schlägt eine Synchronisierung fehl, etwa weil der Kalenderanbieter kurz nicht erreichbar ist oder die API neu startet, wird sie automatisch wiederholt statt verloren zu gehen, und Wiederholungen legen nie einen doppelten Kalendereintrag an.
- Beim Bestätigen oder Stornieren eines Termins werden keine E-Mails oder Kalender-Updates mehr verschickt, wenn die Änderung selbst nicht gespeichert werden konnte.
- Buchungsseite und Buchungsprüfung berücksichtigen Pufferzeiten jetzt gleich. Bisher konnte ein als frei angezeigter Termin beim Buchen abgelehnt werden (oder umgekehrt), wenn ein Kalender vor und nach Terminen unterschiedliche Puffer hatte.
- Outlook- und Google-Kalenderverbindungen verlieren keine gespeicherten Anmeldedaten mehr, wenn mehrere Synchronisierungen gleichzeitig den Zugriff erneuern.
- Der Browser-Tab der Bestätigungs- und Stornierungsseite zeigte einen Platzhalter statt des Seitennamens.

### Entfernt
