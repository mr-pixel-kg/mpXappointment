## [Unreleased]

### Neu

- Plattform-Admins können sich aus der Benutzerliste oder der Benutzerdetailseite im Adminbereich als ein anderer Benutzer anmelden und sehen und können dann genau das, was dieser Benutzer kann. Die Anmeldung endet spätestens nach einer Stunde, ein Banner zeigt, wer angemeldet ist, und bietet die Rückkehr zum Admin-Konto an. Jede Aktion wird im Audit-Log mit dem Admin als handelnder Person protokolliert. Admin-Konten können nicht übernommen werden, und diese Sitzungen erscheinen nicht in der eigenen Sitzungsliste des Benutzers.
- Buchungsseiten, die nicht mehr laden, fallen jetzt sofort auf. Die Buchungs-Registry im Adminbereich markiert die betroffene Buchungsseite als nicht gesund und zeigt, was nicht funktioniert, und das Uptime-Monitoring meldet sie als ausgefallen.

### Geändert

### Behoben

- Das Dashboard meldet dich nicht mehr ab, wenn die API kurz nicht erreichbar ist, etwa während eines Neustarts. Die Sitzung bleibt erhalten, ein Hinweis zur Wiederverbindung erscheint, und es geht weiter, sobald die API wieder antwortet. Abgemeldet wirst du nur noch, wenn der Server die Sitzung tatsächlich ablehnt.
- Beim Abmelden wird jetzt auch die Sitzung auf dem Server beendet.

### Entfernt
