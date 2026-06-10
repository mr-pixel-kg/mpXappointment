## [Unreleased]

### Neu

### Geändert

- Die Einstellungsseiten für Import und Export einer Organisation wurden für ein klareres und einheitlicheres Erscheinungsbild überarbeitet. Auswahl der Ressourcen, Datei-Upload und Optionsschalter verwenden jetzt ein einheitliches Karten- und Formularlayout, und die Importübersicht (erstellt, aktualisiert, übersprungen, Fehler) wird als kompakte Leiste direkt über der Ergebnistabelle angezeigt statt in großen farbigen Kästen.

### Behoben

- Fehler beim Importieren von Mitgliedern aus einer Datei behoben, die den Organisationsinhaber enthält. Beim Export von Mitgliedern wird eine Zeile mit der Rolle „owner" geschrieben; das erneute Importieren dieser Datei schlug bisher mit `invalid role "owner"` fehl. Die Inhaber-Zeile wird jetzt automatisch akzeptiert und übersprungen, sodass ein Mitglieder-Export ohne manuelle Änderungen wieder importiert werden kann.

### Entfernt
