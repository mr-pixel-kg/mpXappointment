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
- Neue Einstellung „Ereignisse mit Status ‚Frei‘ als verfügbar behandeln“ im Microsoft-Kalender-Plugin: In Outlook als „Frei“ markierte Ereignisse geben jetzt buchbare Zeit frei — genau wie eine Verfügbarkeitsausnahme in mpXappointment. Das funktioniert auch an Tagen außerhalb Ihrer wöchentlichen Arbeitszeiten, sodass Sie zusätzliche Verfügbarkeit direkt aus Outlook heraus freigeben können. Ganztägige „Frei“-Ereignisse geben den gesamten Tag frei und lassen sich über eine separate Einstellung ausschließen. Blockierende Ausnahmen und überlappende „Beschäftigt“-Ereignisse haben weiterhin Vorrang. Die Einstellung ist standardmäßig deaktiviert.
- Buchungen, die ganze Tage umfassen, werden jetzt automatisch als ganztägige Termine erkannt und in E-Mails, auf der Bestätigungsseite und im Dashboard als „Ganztägig“ statt als Zeitspanne „00:00 - 00:00“ angezeigt.
- Verfügbarkeitsausnahmen können jetzt als echte ganztägige Einträge gespeichert werden. Der Ausnahme-Editor funktioniert unverändert — aktivieren Sie „Ganztägig“ und wählen Sie einen einzelnen Tag oder einen Zeitraum.
- Terminlisten und die Dashboard-Übersicht zeigen bei mehrtägigen ganztägigen Terminen jetzt die Anzahl der Tage an.
- Das Dashboard erkennt jetzt, wenn eine neue Version veröffentlicht wurde, und zeigt einen Hinweis mit der Schaltfläche „Neu laden“. Der Hinweis bleibt bestehen, bis Sie darauf reagieren, und nach dem Neuladen befinden Sie sich weiterhin auf der Seite, auf der Sie gearbeitet haben. Bisher lief ein geöffnetes Dashboard mit der alten Version weiter, bis es manuell neu geladen wurde.

### Geändert

- In Outlook abgesagte Ereignisse blockieren Buchungszeiten standardmäßig nicht mehr. Aktivieren Sie „Abgesagte Ereignisse blockieren“, um das bisherige Verhalten wiederherzustellen.
- Ganztägige Outlook-Ereignisse blockieren standardmäßig nicht mehr den gesamten Tag. Aktivieren Sie „Ganztägige Ereignisse blockieren“, um das bisherige Verhalten wiederherzustellen.
- Ganztägige Termine erscheinen jetzt in der Ganztages-Zeile oberhalb des Dashboard-Kalenders statt als durchgehender Block im Tagesverlauf.

### Behoben

- Der Microsoft-Kalender prüft die Verfügbarkeit jetzt anhand des in den Plugin-Einstellungen ausgewählten Kalenders. Zuvor wurden immer alle Kalender des verbundenen Kontos verwendet, sodass fremde Kalender Buchungszeiten blockieren konnten.
- Der Microsoft-Kalender übersieht bei Kalendern mit sehr vielen Einträgen im abgefragten Zeitraum keine Ereignisse mehr.
- Beim Speichern eines Kalenders wird die Zeitzone nicht mehr auf „UTC“ zurückgesetzt. Beim Ändern einer beliebigen Einstellung, etwa Name oder Farbe, blieb die Zeitzone nur erhalten, wenn sie mit der Änderung erneut gesendet wurde.
- Beim Speichern eines Kalenders oder eines Formulars wird die Sichtbarkeit nicht mehr auf „Privat“ zurückgesetzt, wenn die Sichtbarkeit nicht Teil der Änderung ist.
- Kalenderdateien im Anhang von Bestätigungs-E-Mails importieren ganztägige Buchungen jetzt als richtige ganztägige Einträge in Outlook, Apple Kalender und Google Kalender. Zuvor wurden sie als zeitgebundener Block eingetragen, der bis in den Folgetag reichte.
- Ganztägige Buchungen, die mit Google Kalender und Outlook synchronisiert werden, werden jetzt als native ganztägige Ereignisse angelegt statt als zeitgebundene Ereignisse ab Mitternacht.
- E-Mails zu mehrtägigen ganztägigen Buchungen zeigen im Zeitraum keinen Tag zu viel mehr an.
- Die Liste der Verfügbarkeitsausnahmen bleibt nicht mehr leer, wenn eine ganztägige Ausnahme vorhanden ist.
- Ganztägige Verfügbarkeitsausnahmen bleiben jetzt bis zum Ablauf ihres letzten Tages unter „Anstehend“, statt zu früh als vergangen einsortiert zu werden.
- Das Bearbeiten einer ganztägigen Verfügbarkeitsausnahme speichert die Änderung jetzt, statt sie unbemerkt zu verwerfen.
- Terminbenachrichtigungen in Discord, Google Kalender und Outlook zeigen bei ganztägigen Buchungen jetzt „Ganztägig“ und die Anzahl der Tage statt „00:00 - 00:00“ und einer Dauer in Minuten.
- Kalender in Zeitzonen westlich von UTC, etwa in Nord- und Südamerika, bieten nicht mehr die Öffnungszeiten des Vortags an. Ein montags geöffneter Kalender konnte für den angefragten Tag die Zeiten des Sonntags — oder gar keine Zeiten — anzeigen.
- Gesperrte Tage zeigen bei der Ansicht eines einzelnen Tages keine buchbaren Zeiten mehr an. Die Zeiten wurden angeboten, jede Buchung aber abgelehnt, weil die Sperre beim Blick auf nur diesen einen Tag unberücksichtigt blieb.
- Das Dashboard lädt nach der Veröffentlichung einer neuen Version nicht mehr mit einer leeren Seite. Der Browser konnte eine veraltete Seite behalten, die auf nicht mehr vorhandene Dateien verwies.

### Entfernt
