![contributing.png](assets/contributing.png)
#### TODO Migrating to Contributing.md Documentation instead?

# Git

Als VCS wird Git verwendet.

# Branches
- **main**: Enthält getesteten production-ready Code.
- **development**: Wird für die Entwicklung verwendet.

# Workflow
- Die Entwicklung findet auf dem development Branch statt.
- Für größere Änderungen wie neue Features, Refactorings, etc können eigene Branche angelegt werden.
    - feature/\<name\>
    - refactoring/\<name\>
    - bugfix/\<name\>
- Code, der alle Tests besteht, darf auf den main-Branch gemerged werden. Es befindet sich also nur production-ready code im main-Branch.
- Neue Versionen werden über Git/Github als Tags angelegt.
- Bevor der Code aus dem main-Branch in die Produktionsumgebung deployed wird, wird es zuerst ins Staging-Environment geladen, wo manuell nochmal die funktionalität geprüft wird.

## Neue Version anlegen
1. Prüfen ob alle Tests bestanden sind (Code-Style, Static-Code-Analysis, Unit-/Integration-/Application-Tests)
2. Änderungen in die Datei CHANGELOG.md eintragen
3. Neues Tag für die Version in Git anlegen und in Github ein Release erstellen

`git tag -a v1.0.0 -m "v1.0.0"`

`git push origin v1.0.0"`