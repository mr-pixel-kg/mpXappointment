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




FAQ / Errors

<details>
<summary>Fehlermeldung bei MacOS: Got error running globalSetup: An error occurred getting a credential</summary>
Bei MacOS kann es passieren, dass beim ausführen der E2E Tests folgende Fehlermeldung auftritt, weil probleme beim Docker Credentials lesen auftreten.

```
manuel.kienlein@MacBook-Pro-von-Manuel api % yarn run test:e2e             
yarn run v1.22.22
$ jest -c ./test/jest-e2e.config.ts
Error: Jest: Got error running globalSetup - /Users/manuel.kienlein/WebstormProjects/mpXappointment/api/test/setup/e2e-global-setup.ts, reason: An error occurred getting a credential
at ChildProcess.<anonymous> (/Users/manuel.kienlein/WebstormProjects/mpXappointment/api/node_modules/testcontainers/build/container-runtime/auth/credential-provider.js:29:35)
at ChildProcess.emit (node:events:508:28)
at maybeClose (node:internal/child_process:1101:16)
at Socket.<anonymous> (node:internal/child_process:457:11)
at Socket.emit (node:events:508:28)
at Pipe.<anonymous> (node:net:346:12)
error Command failed with exit code 1.
```

Der Fehler kann durch setzen einer Enviornment Variable behoben werden:

```
export DOCKER_AUTH_CONFIG='{"auths":{}}'
yarn run test:e2e
```

</details>