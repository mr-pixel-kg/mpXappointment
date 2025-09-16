# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-09-15

### Overview
Beta Version 3.0 represents a complete rewrite with modern frameworks. Migrating from Express.js to NestJS and from standalone Vue 3 to Vite powered Vue 3. The architecture has evolved from single instance deployments to a proper multi-tenant SaaS solution with advanced organizational hierarchy and scalable architecture with new plugin functionality and more complex security features, mailing and organization management for users

### Added

#### Taskfiles
- added better project management commands via [Taskfiles](https://taskfile.dev/)

#### Core Systems
- **Multi-tenant Architecture** - Organization-based multi-tenancy with role-based access control
- **Authentication System** - JWT authentication, email verification, password reset, device tracking
- **Authorization** - Role-based permissions (Owner, Admin, Member)

#### Organization & Team Management
- **Organizations** - Multiple organizations per user, custom slugs, profile pictures
- **Memberships** - Email invitations, role management, ownership transfer
- **Notifications** - User and organization-level notifications with read status tracking

#### Calendar & Scheduling
- **Calendars** - Multiple calendars per organization with custom branding and icons
- **Contributors** - Team members with specific calendar permissions
- **Time Segments** - Flexible availability configuration with working hours
- **Appointments** - Booking system with confirmation tokens and cancellation support

#### Form Builder
- **Dynamic Forms** - Drag-and-drop builder with multiple field types
- **Multi-step Forms** - Sequential form pages with validation
- **Form Templates** - Reusable form library with duplication
- **Submissions** - Data collection linked to calendar bookings

#### Plugin System
- **Plugin Architecture** - Extensible system for calendar integrations
- **Kerio Exchange Plugin** - Bi-directional sync with conflict resolution (on demand for good performance)
- **Health Monitoring** - Plugin status tracking and error handling
- **Sync Logs** - Activity tracking and metrics collection

#### External Booking
- **Public Interface** - SEO-friendly booking URLs (/:orgSlug/:calendarSlug)
- **Slot Detection** - Available time calculation based on segments
- **Booking Flow** - Multi-step process with form integration

#### Technical Stack
- **Backend** - NestJS, TypeScript, PostgreSQL, TypeORM
- **Frontend** - Vue 3, Vite, TypeScript, Pinia
- **Infrastructure** - Docker, MinIO (S3), Mailgun
- **UI Framework** - Tailwind CSS, shadcn-vue components

