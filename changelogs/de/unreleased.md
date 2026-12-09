## [Unreleased]

### Neu

- Alte Buchungslinks funktionieren weiter, wenn eine Organisation, ein Kalender, ein Buchungsformular oder ein Formular umbenannt wird: Der bisherige Link leitet dauerhaft auf den neuen weiter, auch in Einbettungen. Wird ein Formular umbenannt, erhalten auch die Buchungsformulare, die noch dessen Slug verwenden, den neuen Slug, sofern er im jeweiligen Kalender frei ist. Eine neue Organisation, ein neuer Kalender oder ein neues Formular mit einem früheren Slug übernimmt den Link von der Weiterleitung. Plattform-Admins sehen diese Weiterleitungen auf den Organisations- und Kalenderseiten im Adminbereich und können dort Aliase für eine ganze Organisation, einen Kalender, ein Buchungsformular in einem Kalender oder ein Formular in allen Kalendern anlegen.
- Plattform-Admins können sich aus der Benutzerliste oder der Benutzerdetailseite im Adminbereich als ein anderer Benutzer anmelden und sehen und können dann genau das, was dieser Benutzer kann. Die Anmeldung endet spätestens nach einer Stunde, ein Banner zeigt, wer angemeldet ist, und bietet die Rückkehr zum Admin-Konto an. Jede Aktion wird im Audit-Log mit dem Admin als handelnder Person protokolliert. Admin-Konten können nicht übernommen werden, und diese Sitzungen erscheinen nicht in der eigenen Sitzungsliste des Benutzers.

### Geändert

### Behoben

- Das Dashboard meldet dich nicht mehr ab, wenn die API kurz nicht erreichbar ist, etwa während eines Neustarts. Die Sitzung bleibt erhalten, ein Hinweis zur Wiederverbindung erscheint, und es geht weiter, sobald die API wieder antwortet. Abgemeldet wirst du nur noch, wenn der Server die Sitzung tatsächlich ablehnt.
- Beim Abmelden wird jetzt auch die Sitzung auf dem Server beendet.

### Entfernt
