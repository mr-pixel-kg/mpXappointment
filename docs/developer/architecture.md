# Architecture

## Tech Stack

| Layer     | Technology                                |
| --------- | ----------------------------------------- |
| Dashboard | Vue 3 + Vite (TypeScript)                 |
| Booking   | Nuxt 4 SSR (TypeScript)                   |
| API       | NestJS (TypeScript)                       |
| Database  | PostgreSQL 17                             |
| Cache     | Redis 7 + BullMQ                          |
| Storage   | MinIO (S3-compatible)                     |
| Mail      | SMTP / Resend + React Email templates     |
| Plugins   | Decorator-driven SDK with lifecycle hooks |
| Gateway   | Traefik                                   |
| Docs      | VitePress                                 |

## System Overview

```mermaid
graph TB
  accTitle: System Overview
  Browser["Browser"]

  subgraph Gateway["Reverse Proxy"]
    Traefik["Traefik"]
  end

  Browser --> Traefik

  subgraph Containers["Application Containers"]
    direction LR
    Dashboard["Dashboard<br/><small>Vue 3 + Vite</small>"]
    Booking["Booking<br/><small>Nuxt 4 SSR</small>"]
    CustomBooking["Custom Booking<br/><small>Nuxt 4 SSR</small>"]
    subgraph APIContainer["API (NestJS)"]
      direction LR
      Core["Core<br/><small>REST API</small>"]
      Plugins["Plugins<br/><small>Plugin SDK</small>"]
    end
    Docs["Docs<br/><small>VitePress</small>"]
  end

  Traefik --> Dashboard
  Traefik --> Booking
  Traefik --> CustomBooking
  Traefik --> Core
  Traefik --> Docs

  Dashboard -- "REST" --> Core
  Booking -- "REST" --> Core
  CustomBooking -- "REST" --> Core
  CustomBooking -. "registry<br/>heartbeat" .-> Core
  Core --> Plugins

  subgraph Infrastructure["Infrastructure"]
    direction TB
    Postgres[("PostgreSQL 17")]
    Postgres ~~~ RedisGroup
    subgraph RedisGroup["Redis 7"]
      direction LR
      Cache[("Cache")]
      BullMQ[("BullMQ<br/><small>Job Queue</small>")]
    end
    RedisGroup ~~~ MinIO
    MinIO[("MinIO<br/><small>S3 Storage</small>")]
  end

  Core --> Postgres
  Core --> Cache
  Core --> BullMQ
  Core --> MinIO

  subgraph Services["Services"]
    direction LR
    SMTP["SMTP / Resend"]
    UptimeKuma["Uptime Kuma"]
    subgraph External["External Services"]
      direction LR
      MSGraph["Microsoft<br/>Graph API"]
      DiscordAPI["Discord API"]
    end
  end

  Core --> SMTP
  Core -. "status" .-> UptimeKuma
  Plugins --> MSGraph
  Plugins --> DiscordAPI

  classDef browser fill:#B0BEC5,stroke:#546E7A,color:#000
  classDef gateway fill:#FFB74D,stroke:#F57C00,color:#000
  classDef app fill:#4FC3F7,stroke:#0288D1,color:#000
  classDef api fill:#81C784,stroke:#388E3C,color:#000
  classDef infra fill:#CE93D8,stroke:#7B1FA2,color:#000
  classDef external fill:#EF9A9A,stroke:#C62828,color:#000
  classDef mail fill:#FFE082,stroke:#F9A825,color:#000

  class Browser browser
  class Traefik gateway
  class Dashboard,Booking,CustomBooking,Docs app
  class Core api
  class Plugins api
  class Postgres,Cache,BullMQ,MinIO infra
  class SMTP,UptimeKuma mail
  class MSGraph,DiscordAPI external
```
