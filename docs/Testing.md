![testing.png](assets/testing.png)


Fürs Testing muss eine `.env` im Projekt-Root existieren.

## Allgemeines

- Services enthalten die Business-Logik der Anwendung und sollten deshalb eine möglichst hohe Testabdeckung (> 80%) haben
- Components enthalten hingegen weniger Logik und werden häufig von Services oder Controllern verwendet, weshalb separate Tests hierfür schön sind, aber nicht zwingend erforderlich.
- Controller sollen enthalten hauptsächlich Glue-Code enthalten. Trotzdem muss jede Route explizit getestet werden um so Fehler zu erkennen.

## Benennung von Tests
Tests befinden sich im Ordner **tests**:
- **Controller**: Testfälle für die Controller
- **Service**: Testfälle für Services

Der Name der Tests sollte aus drei Teilen bestehen:
- aus dem Namen der Methode, die getestet wird
- aus den Bedingungen, unter denen getestet wird
- aus dem erwarteten Verhalten, wenn das Szenario aufgerufen wird

## Best Practices
- Tests sollten einfach sein (low cyclomatic complexity)
- Viele Helferfunktionen verwenden
- Dumme Tests mit einfachen Konstanten schreiben
- Möglichst wenig Dependencies aus Production-Code verwenden (Unabhängigkeit & Isolation)
- KISS > DRY (“Keep it simple, Stupid!” and “Don’t repeat yourself!”)
- Tests kommentieren, so dass es leicht verständlich ist, was wie getestet wird.