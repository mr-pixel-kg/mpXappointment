# Database Seed Data Reference

This document provides a comprehensive reference of all demo data created by the database seeding system.

## 🔐 Test Accounts

All user accounts share the same password for easy testing:

**Universal Password:** `Password123!`

---

## 👥 User Accounts (5 Total)

### 1. Alice Johnson (Organization Owner)
- **Email:** `alice.johnson@example.com`
- **Password:** `Password123!`
- **Name:** Alice Johnson
- **Role:** `USER`
- **Email Verified:** ✅ Yes
- **Organization:** Acme Corporation (OWNER)

### 2. Bob Smith (Organization Owner)
- **Email:** `bob.smith@example.com`
- **Password:** `Password123!`
- **Name:** Bob Smith
- **Role:** `USER`
- **Email Verified:** ✅ Yes
- **Organization:** Tech Innovators Inc (OWNER)

### 3. Charlie Davis (Organization Member)
- **Email:** `charlie.davis@example.com`
- **Password:** `Password123!`
- **Name:** Charlie Davis
- **Role:** `USER`
- **Email Verified:** ✅ Yes
- **Organization:** Acme Corporation (MEMBER)

### 4. Diana Miller (No Organization)
- **Email:** `diana.miller@example.com`
- **Password:** `Password123!`
- **Name:** Diana Miller
- **Role:** `USER`
- **Email Verified:** ✅ Yes
- **Organization:** None

### 5. Admin User (Admin Account)
- **Email:** `admin@example.com`
- **Password:** `Password123!`
- **Name:** Admin User
- **Role:** `ADMIN`
- **Email Verified:** ✅ Yes
- **Organization:** None

---

## 🏢 Organizations (2 Total)

### 1. Acme Corporation
- **Name:** Acme Corporation
- **Slug:** `acme-corporation`
- **Description:** A leading provider of innovative solutions
- **Status:** Active
- **Color:** `#3B82F6` (Blue)
- **Plan:** Premium
- **Owner:** Alice Johnson
- **Members:** 2 (Alice as OWNER, Charlie as MEMBER)

### 2. Tech Innovators Inc
- **Name:** Tech Innovators Inc
- **Slug:** `tech-innovators-inc`
- **Description:** Driving the future of technology
- **Status:** Active
- **Color:** `#10B981` (Green)
- **Plan:** Business
- **Owner:** Bob Smith
- **Members:** 1 (Bob as OWNER)

---

## 👥 Memberships & Team Structure

### Acme Corporation Team
- **Alice Johnson** - OWNER, ACTIVE
- **Charlie Davis** - MEMBER, ACTIVE (invited by Alice)

### Tech Innovators Inc Team
- **Bob Smith** - OWNER, ACTIVE

### Users Without Organization
- **Diana Miller** - No memberships
- **Admin User** - No memberships

---

## 📊 Summary Statistics

| Entity | Count | Notes |
|--------|-------|-------|
| **Users** | 5 total | 1 admin, 2 owners, 2 regular users |
| **Organizations** | 2 total | All predefined |
| **Memberships** | 3 total | All ACTIVE |
| **Users with Orgs** | 3 users | Alice, Bob, Charlie |
| **Users without Orgs** | 2 users | Diana, Admin |

---

## 🔑 Quick Login Reference

### Admin Account
```
Email: admin@example.com
Password: Password123!
```

### Organization Owners
```
Alice (Acme Owner):
  Email: alice.johnson@example.com
  Password: Password123!

Bob (Tech Innovators Owner):
  Email: bob.smith@example.com
  Password: Password123!
```

### Organization Member
```
Charlie (Acme Member):
  Email: charlie.davis@example.com
  Password: Password123!
```

### User Without Organization
```
Diana (No Org):
  Email: diana.miller@example.com
  Password: Password123!
```
