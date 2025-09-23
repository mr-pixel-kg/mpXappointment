![commands.png](assets/commands.png)

Dieses Dokument bietet eine umfassende Dokumentation aller verfügbaren Taskfile Commands im **mpXappointment** Projekt.

## Inhaltsverzeichnis

* [Übersicht](#übersicht)
* [Erste Schritte](#erste-schritte)
* [Entwicklungsbefehle](#entwicklungsbefehle)
* [Docker Befehle](#docker-befehle)
* [Datenbankoperationen](#datenbankoperationen)
* [Codequalität](#codequalität)
* [Befehlsreferenz](#befehlsreferenz)

## Übersicht

Das Projekt verwendet [Task](https://taskfile.dev) als Task Runner zur Verwaltung von Entwicklungs Workflows, Docker
Containern, Datenbankoperationen und Code Qualitätsprüfungen. Die Konfiguration ist auf mehrere Taskfiles aufgeteilt.
Task fungiert dabei ähnlich wie die `bin/console` in Symfony oder als moderner Ersatz für klassische Makefiles.

* **Root Taskfile** (`/Taskfile.yml`) – Hauptorchestrierung und Docker Befehle
* **API Taskfile** (`/api/taskfiles/Taskfile.yml`) – API spezifische Entwicklungsbefehle
* **Web Taskfile** (`/web/taskfiles/Taskfile.yml`) – Web spezifische Entwicklungsbefehle
* **TypeORM Taskfile** (`/api/taskfiles/typeorm.taskfile.yml`) – Datenbankoperationen

## Erste Schritte

### Initiale Einrichtung

Nach dem Klonen des Repositories den Setup Befehl ausführen, um alle Abhängigkeiten zu installieren:

```bash
task setup
```

Dieser Befehl führt aus:

* Installation der API Deps (`yarn --cwd ./api install`)
* Installation der Web Deps (`yarn --cwd ./web install`)

### Alle verfügbaren Befehle auflisten

```bash
task
# oder
task --list
```

## Entwicklungsbefehle

### API Entwicklung

API Entwicklungsserver starten:

```bash
task api:dev
```

### Web Entwicklung

Web Entwicklungsserver starten:

```bash
task web:dev
```

## Docker Befehle

Das Projekt unterstützt mehrere Docker Umgebungen: Entwicklung, Infrastruktur und Produktion.

### API Docker Befehle

| Befehl                    | Beschreibung                                    |
|---------------------------|-------------------------------------------------|
| `task docker:api:up`      | Startet API-Container im Detached-Modus         |
| `task docker:api:build`   | Baut API-Docker-Images                          |
| `task docker:api:down`    | Stoppt API-Container                            |
| `task docker:api:destroy` | Stoppt und entfernt API-Container inkl. Volumes |
| `task docker:api:restart` | Startet API-Container neu (stoppen und starten) |

### Web Docker Befehle

| Befehl                    | Beschreibung                                    |
|---------------------------|-------------------------------------------------|
| `task docker:web:up`      | Startet Web-Container im Detached-Modus         |
| `task docker:web:build`   | Baut Web-Docker-Images                          |
| `task docker:web:down`    | Stoppt Web-Container                            |
| `task docker:web:destroy` | Stoppt und entfernt Web-Container inkl. Volumes |
| `task docker:web:restart` | Startet Web-Container neu                       |

### Infrastruktur Docker Befehle

Die Infrastruktur umfasst Dienste wie PostgreSQL und MinIO:

| Befehl                      | Beschreibung                                              |
|-----------------------------|-----------------------------------------------------------|
| `task docker:infra:up`      | Startet Infrastruktur-Container (PostgreSQL, MinIO usw.)  |
| `task docker:infra:down`    | Stoppt Infrastruktur-Container                            |
| `task docker:infra:destroy` | Stoppt und entfernt Infrastruktur-Container inkl. Volumes |
| `task docker:infra:restart` | Startet Infrastruktur-Container neu                       |

### Produktions Docker Befehle

| Befehl                     | Beschreibung                                            |
|----------------------------|---------------------------------------------------------|
| `task docker:prod:up`      | Startet Produktions-Stack                               |
| `task docker:prod:build`   | Baut Produktions-Images                                 |
| `task docker:prod:down`    | Stoppt Produktions-Container                            |
| `task docker:prod:destroy` | Stoppt und entfernt Produktions-Container inkl. Volumes |
| `task docker:prod:restart` | Startet Produktions-Container neu                       |

## Datenbankoperationen

Das Projekt verwendet TypeORM für Datenbankoperationen. Alle Befehle sind mit `api:typeorm:` prefixiert.

### Migrationsbefehle

| Befehl                                | Beschreibung                                                   | Nutzung                                                |
|---------------------------------------|----------------------------------------------------------------|--------------------------------------------------------|
| `task api:typeorm:migration:create`   | Erstellt eine neue leere Migrationsdatei                       | `task api:typeorm:migration:create -- MigrationName`   |
| `task api:typeorm:migration:generate` | Generiert Migration aus Entitätsänderungen (wie Doctrine diff) | `task api:typeorm:migration:generate -- MigrationName` |
| `task api:typeorm:migration:run`      | Führt alle ausstehenden Migrationen aus                        | `task api:typeorm:migration:run`                       |
| `task api:typeorm:migration:show`     | Zeigt alle Migrationen und deren Status an                     | `task api:typeorm:migration:show`                      |
| `task api:typeorm:migration:revert`   | Macht die zuletzt ausgeführte Migration rückgängig             | `task api:typeorm:migration:revert`                    |
| `task api:typeorm:migration:log`      | Zeigt SQL-Abfragen der ausstehenden Migrationen                | `task api:typeorm:migration:log`                       |

### Schema Befehle

| Befehl                            | Beschreibung                         | Warnung                                       |
|-----------------------------------|--------------------------------------|-----------------------------------------------|
| `task api:typeorm:migration:sync` | Synchronisiert Schema mit Entities   | ⚠️ GEFÄHRLICH - kann Datenverlust verursachen |
| `task api:typeorm:migration:drop` | Löscht das komplette Datenbankschema | ⚠️ GEFÄHRLICH - löscht alle Daten             |

### Cache und Query Befehle

| Befehl                         | Beschreibung                  | Nutzung                                           |
|--------------------------------|-------------------------------|---------------------------------------------------|
| `task api:typeorm:cache:clear` | Leert den TypeORM Query-Cache | `task api:typeorm:cache:clear`                    |
| `task api:typeorm:query`       | Führt rohe SQL-Abfrage aus    | `task api:typeorm:query -- 'SELECT * FROM users'` |

### Datenbankkonfiguration

Die TypeORM Befehle verwenden folgende Konfigurationen:

* **CLI Data Source**: `./src/database/typeorm.config.ts` (für CLI-Befehle)
* **App Data Source**: `./src/database/data-source.ts` (für die Anwendung)
* **Migrationsverzeichnis**: `./src/database/migrations`
* **Environment Datei**: `../.env`

Die Befehle laden automatisch die Umgebungsvariablen aus der `.env` Datei im Projektstammverzeichnis.

## Codequalität

### API Codequalität

| Befehl              | Beschreibung                       |
|---------------------|------------------------------------|
| `task api:lint`     | Führt api Linting aus              |
| `task api:lint:fix` | Führt api Linting mit Auto-Fix aus |

### Web Codequalität

| Befehl              | Beschreibung                  |
|---------------------|-------------------------------|
| `task web:lint`     | Führt Web Linting aus         |
| `task web:lint:fix` | Führt web Linting mit fix aus |

## Befehlsreferenz

### Alphabetische Liste aller Befehle

| Befehl                                | Modul   | Beschreibung                                              |
|---------------------------------------|---------|-----------------------------------------------------------|
| `task`                                | Root    | Zeigt verfügbare Tasks an                                 |
| `task api:dev`                        | API     | Startet API-Entwicklungsserver                            |
| `task api:lint`                       | API     | Führt API-Linting aus                                     |
| `task api:lint:fix`                   | API     | Führt API-Linting mit Auto-Fix aus                        |
| `task api:typeorm:cache:clear`        | TypeORM | Leert den TypeORM Query-Cache                             |
| `task api:typeorm:migration:create`   | TypeORM | Erstellt eine neue leere Migrationsdatei                  |
| `task api:typeorm:migration:drop`     | TypeORM | Löscht das komplette Datenbankschema (gefährlich!)        |
| `task api:typeorm:migration:generate` | TypeORM | Generiert Migration aus Entitätsänderungen                |
| `task api:typeorm:migration:log`      | TypeORM | Zeigt SQL-Abfragen der ausstehenden Migrationen           |
| `task api:typeorm:migration:revert`   | TypeORM | Macht die zuletzt ausgeführte Migration rückgängig        |
| `task api:typeorm:migration:run`      | TypeORM | Führt alle ausstehenden Migrationen aus                   |
| `task api:typeorm:migration:show`     | TypeORM | Zeigt alle Migrationen und deren Status                   |
| `task api:typeorm:migration:sync`     | TypeORM | Synchronisiert Schema mit Entities (kann Daten löschen!)  |
| `task api:typeorm:query`              | TypeORM | Führt rohe SQL-Abfrage aus                                |
| `task docker:api:build`               | Docker  | Baut API-Images                                           |
| `task docker:api:destroy`             | Docker  | Stoppt und entfernt API-Container inkl. Volumes           |
| `task docker:api:down`                | Docker  | Stoppt API-Container                                      |
| `task docker:api:restart`             | Docker  | Startet API-Container neu                                 |
| `task docker:api:up`                  | Docker  | Startet API-Container                                     |
| `task docker:infra:destroy`           | Docker  | Stoppt und entfernt Infrastruktur-Container inkl. Volumes |
| `task docker:infra:down`              | Docker  | Stoppt Infrastruktur-Container                            |
| `task docker:infra:restart`           | Docker  | Startet Infrastruktur-Container neu                       |
| `task docker:infra:up`                | Docker  | Startet Infrastruktur-Container                           |
| `task docker:prod:build`              | Docker  | Baut Produktions-Images                                   |
| `task docker:prod:destroy`            | Docker  | Stoppt und entfernt Produktions-Container inkl. Volumes   |
| `task docker:prod:down`               | Docker  | Stoppt Produktions-Container                              |
| `task docker:prod:restart`            | Docker  | Startet Produktions-Container neu                         |
| `task docker:prod:up`                 | Docker  | Startet Produktions-Stack                                 |
| `task docker:web:build`               | Docker  | Baut Web-Images                                           |
| `task docker:web:destroy`             | Docker  | Stoppt und entfernt Web-Container inkl. Volumes           |
| `task docker:web:down`                | Docker  | Stoppt Web-Container                                      |
| `task docker:web:restart`             | Docker  | Startet Web-Container neu                                 |
| `task docker:web:up`                  | Docker  | Startet Web-Container                                     |
| `task setup`                          | Root    | Richtet das Projekt ein (installiert Abhängigkeiten)      |
| `task web:dev`                        | Web     | Startet Web-Entwicklungsserver                            |
| `task web:lint`                       | Web     | Führt Web-Linting aus                                     |
| `task web:lint:fix`                   | Web     | Führt Web-Linting mit Auto-Fix aus                        |

## Typische Workflows

### Entwicklungsumgebung starten

1. **Projekt einrichten (nur beim ersten Mal):**

   ```bash
   task setup
   ```

2. **Infrastruktur starten:**

   ```bash
   task docker:infra:up
   ```

3. **API Entwicklung starten:**

   ```bash
   task api:dev
   ```

4. **Web Entwicklung starten (in einem anderen Terminal):**

   ```bash
   task web:dev
   ```

### Datenbank Workflow für Entwicklung

1. **Neue Migration erstellen:**

   ```bash
   task api:typeorm:migration:create -- CreateUsersTable
   ```

2. **Migration aus Entitätsänderungen generieren:**

   ```bash
   task api:typeorm:migration:generate -- UpdateUserEntity
   ```

3. **Migrationen ausführen:**

   ```bash
   task api:typeorm:migration:run
   ```

4. **Migrationsstatus prüfen:**

   ```bash
   task api:typeorm:migration:show
   ```

### Produktions-Deployment

1. **Produktions-Images bauen:**

   ```bash
   task docker:prod:build
   ```

2. **Produktions-Stack starten:**

   ```bash
   task docker:prod:up
   ```

### Codequalität prüfen

Linting für API und Web ausführen:

```bash
task api:lint
task web:lint
```

Linting-Probleme automatisch beheben:

```bash
task api:lint:fix
task web:lint:fix
```

## Environment Konfiguration

Alle Docker Befehle verwenden die `.env`-Datei für die Umgebungsvariablen. Stelle sicher, dass eine korrekt
konfigurierte `.env`-Datei im Projekt Root vorhanden ist, bevor Docker Befehle ausgeführt werden.

## Fehlerbehebung

### Häufige Probleme

1. **Docker Befehle schlagen fehl**: Sicherstellen, dass Docker läuft und `.env` vorhanden ist
2. **Migrationen schlagen fehl**: Datenbankverbindung und Environment Variablen prüfen
3. **Entwicklungsserver starten nicht**: Prüfen, ob Abhängigkeiten mit `task setup` installiert wurden

### Nützliche Debug Befehle

* Migrationsstatus prüfen: `task api:typeorm:migration:show`
* Docker Logs ansehen: `docker compose logs [service-name]`
* Laufende Container prüfen: `docker compose ps`


