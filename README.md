<h1 align="center">
  <br>
  <img src="docs/public/favicon/web-app-manifest-512x512.png" width="160" alt="mpXappointment" />
  <br>
  mpXappointment
  <br>
</h1>

<h4 align="center">Modern appointment scheduling platform for teams and organizations.</h4>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.3.10-blue?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vue.js&logoColor=white" alt="Vue.js" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker" />
</p>

<p align="center">
  <a href="https://status.mpxappointment.app">
    <img src="https://status.mpxappointment.app/api/badge/3/uptime?style=flat-square&label=API" alt="API Uptime" />
  </a>
  <a href="https://status.mpxappointment.app">
    <img src="https://status.mpxappointment.app/api/badge/2/uptime?style=flat-square&label=Dashboard" alt="Dashboard Uptime" />
  </a>
  <a href="https://status.mpxappointment.app">
    <img src="https://status.mpxappointment.app/api/badge/36/uptime?style=flat-square&label=Booking" alt="Booking Uptime" />
  </a>
</p>

<p align="center">
  <a href="https://mpxappointment.app">Website</a> &bull;
  <a href="https://docs.mpxappointment.app">Docs</a> &bull;
  <a href="https://docs.mpxappointment.app/developer/">Developer Docs</a> &bull;
  <a href="https://status.mpxappointment.app">Status</a>
</p>

<p align="center">
  <img src="https://github.com/user-attachments/assets/fc25363f-ca6c-41d2-912c-b94d9e8033f1" width="100%" alt="mpXappointment Preview" />
</p>

## About

mpXappointment is a full-stack SaaS platform for managing appointments, calendars, and availability. It provides a management dashboard for organizations, a public booking interface for customers, and a REST API with plugin extensibility. Built for multi-tenant, multi-language environments with enterprise-grade security.

## Key Features

* Multi-Tenant Organizations
  - Manage multiple organizations with separate calendars, teams, and settings.
* Calendar & Availability Management
  - Weekly schedules, date overrides, buffer times, and automatic conflict detection.
* Public Booking Pages
  - SEO-optimized, server-side rendered booking interface with Schema.org markup.
* Dynamic Form Builder
  - Visual form editor with 17+ field types, conditional logic, and multi-step support.
* Role-Based Access Control
  - Granular permissions at organization, calendar, and form level with distinct roles.
* Two-Factor Authentication
  - TOTP with QR code setup, email OTP fallback, backup codes, and device trust.
* Plugin System
  - Extensible event-driven architecture with a developer SDK for custom integrations.
* Bulk Import & Export
  - CSV and ZIP-based import/export for calendars, forms, members, and invitations.
* Analytics Dashboard
  - Appointment trends, calendar breakdowns, busiest days, cancellation rates, and quota usage.
* Email Notifications
  - Async queue with BullMQ, ICS attachments, SMTP and Resend providers, and retry with backoff.
* Audit Logging
  - Full audit trail with correlation IDs, event filtering, and CSV/JSON export.
* Multi-Language Support
  - English and German across all services with browser detection and user preference.
* Session Management
  - Active session overview, device tracking, single and bulk session revocation.
* Booking Instance Registry
  - Monitor and manage deployed booking instances with health tracking, version info, and decommissioning.
* Docker-Ready Deployment
  - Full Docker Compose stack with Traefik reverse proxy, health checks, and auto-restart.

## Tech Stack

<table>
  <tr>
    <td><b>Backend</b></td>
    <td>
      <img src="https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS" />
      <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
      <img src="https://img.shields.io/badge/TypeORM-FE0803?style=for-the-badge&logo=typeorm&logoColor=white" alt="TypeORM" />
      <img src="https://img.shields.io/badge/BullMQ-3C4858?style=for-the-badge" alt="BullMQ" />
      <img src="https://img.shields.io/badge/Passport-34E27A?style=for-the-badge&logo=passport&logoColor=white" alt="Passport" />
      <img src="https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white" alt="Zod" />
    </td>
  </tr>
  <tr>
    <td><b>Frontend</b></td>
    <td>
      <img src="https://img.shields.io/badge/Vue.js-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white" alt="Vue.js" />
      <img src="https://img.shields.io/badge/Nuxt-00DC82?style=for-the-badge&logo=nuxt.js&logoColor=white" alt="Nuxt" />
      <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
      <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
      <img src="https://img.shields.io/badge/Reka_UI-161618?style=for-the-badge&logoColor=white" alt="Reka UI" />
    </td>
  </tr>
  <tr>
    <td><b>Database</b></td>
    <td>
      <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
      <img src="https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
      <img src="https://img.shields.io/badge/MinIO-C72E49?style=for-the-badge&logo=minio&logoColor=white" alt="MinIO" />
    </td>
  </tr>
  <tr>
    <td><b>DevOps</b></td>
    <td>
      <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
      <img src="https://img.shields.io/badge/Traefik-24A1C1?style=for-the-badge&logo=traefikproxy&logoColor=white" alt="Traefik" />
      <img src="https://img.shields.io/badge/Nginx-009639?style=for-the-badge&logo=nginx&logoColor=white" alt="Nginx" />
      <img src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white" alt="GitHub Actions" />
    </td>
  </tr>
</table>

## Plugins

|                                                                                                    | Plugin                 | Description                                                                                                     |
|:--------------------------------------------------------------------------------------------------:|:-----------------------|:----------------------------------------------------------------------------------------------------------------|
| <img src="packages/api/src/modules/plugins/integrations/microsoft-calendar/icon.svg" width="24" /> | **Microsoft Calendar** | Two-way sync with Microsoft 365, availability checks, Teams meeting creation, and customizable event templates. |
|      <img src="packages/api/src/modules/plugins/integrations/discord/icon.svg" width="24" />       | **Discord**            | Rich embed notifications via webhooks for appointment events with role mentions and custom templates.           |

## Booking Components

All available form fields and step templates rendered from the booking module.

<p align="center">
  <img src="https://github.com/mr-pixel-kg/mpXappointment/releases/latest/download/booking-preview.png" width="100%" alt="Booking Components Preview" />
</p>
