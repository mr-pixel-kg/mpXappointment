<img style="height: 230px;" src="https://github.com/user-attachments/assets/c21ccf1d-6342-4b91-abef-9844cd198192">

# mpXappointment <img src="https://img.shields.io/badge/Project Status-Beta-brightgreen" align="center"/>
mpXappointment allows customers to conveniently and easily schedule appointments with specific employees through a user friendly online form. With EWS integration that syncs the Outlook calendar via Exchange.
## Overview
- [Links](#links)
- [Setup](#setup)
    - [Development](#development)
        - [Environment setup](#environment-setup)
        - [Development Commands](#development-commands)
    - [Production](#production)
        - [Environment setup](#environment-setup-1)
        - [Production Commands](#production-commands)
        - [Deployment](#deployment)
    - [All Commands](#all-commands)
- [Project Structure](#project-structure)
    - [Files](#files)
    - [Database](#database)
    - [API routes](#api-routes)
- [Customizations](#customization)
  - [Email Templates](#email-templates)

## Links
- [Meistertask](https://www.meistertask.com/app/project/rlvuCLTQ/mpxappointment)
- [Slack App](https://mr-pixel.slack.com/marketplace/A07N6SR4WKF-mpxappointment)
- [mpXappointment Beta](https://mpxappointment.zion.mr-pixel.de)
- [Postman](https://www.postman.com/sebastian-stepper/workspace/mpxappointment)

## Setup
commands are always required to be executed in root directory

### Development

#### Environment setup
/api/.env.api
```
# mpXappointment api config

BASE_URL=http://localhost:8080          # frontend url
API_URL=http://localhost:3000           # api url that api should be reachable
API_PORT=3000                           # port that api starts at and gets routet to in docker-compose
LOG_LEVEL=                              # debug/silent/normal


# ews configs

EMAIL=                                  # ews email to access calendar
PASSWORD=                               # ews password to access calendar
URL=                                    # ews server url


# brevo config

BREVO_API_KEY=                          # brevo api key for sending mails to user
BREVO_EMAIL=                            # brevo email you want to use

# admin credentials configurations

ADMIN_USERNAME=                         # username for admin login
ADMIN_PASSWORD=                         # password for admin login
JWT_SECRET=                             # jwt secret for token encryption
```
/frontend/.env.frontend
```
# example env file for slack

# slack
SLACK_PORT=                             # Port that the Oauth flow register route service is running on
CLIENT_ID=                              # Slack app client id
CLIENT_SECRET=                          # Slack app client secret
REDIRECT_URI=                           # Oauth flow redirection URL


EMAIL=                                  # Email to access exchange calendar
PASSWORD=                               # Password to access exchange calendar
URL=                                    # URL to reach exchange server
```
/slack/.env.slack
```
# Slack

SLACK_API_KEY=                          # api key of the app in slack
```
#### Development Commands

Install all dependencies needed for frontend and api
```
npm run setup
```
Run api in development mode
```
npm run dev:api
```
Run frontend in development mode
```
npm run dev:frontend
```
Run slack app in development mode
```
npm run dev:frontend
```
### Production

#### Environment setup
/.env
```
# production env file

# mpXappointment api config

BASE_URL=http://localhost:8080          # frontend url
API_URL=http://localhost:3000           # api url that api should be reachable
API_PORT=3000                           # port that api starts at and gets routet to in docker-compose
LOG_LEVEL=                              # debug/silent/normal


# ews configs

EMAIL=                                  # ews email to access calendar
PASSWORD=                               # ews password to access calendar
URL=                                    # ews server url


# brevo config

BREVO_API_KEY=                          # brevo api key for sending mails to user
BREVO_EMAIL=                            # brevo email you want to use

# admin credentials configurations

ADMIN_USERNAME=                         # username for admin login
ADMIN_PASSWORD=                         # password for admin login
JWT_SECRET=                             # jwt secret for token encryption

# mpXappointment frontend config

VUE_APP_API_URL=http://localhost:3000   # api reachable url that is used in the web to communicate with api


# Docker environment config

PULL_POLICY=build                       # build/always/never
TIME_ZONE=Europe/Berlin                 # timezone inside the docker containers
FRONTEND_PORT=80                        # the port that will be the frontend routet to
DNS_SERVER=1.1.1.1                      # dns server if domain resolve isnt configured in docker environment (use recomended 1.1.1.1 if needed)

# Slack

# example env file for slack

# slack
SLACK_PORT=                             # Port that the Oauth flow register route service is running on
CLIENT_ID=                              # Slack app client id
CLIENT_SECRET=                          # Slack app client secret
REDIRECT_URI=                           # Oauth flow redirection URL


EMAIL=                                  # Email to access exchange calendar
PASSWORD=                               # Password to access exchange calendar
URL=                                    # URL to reach exchange server
```
#### Production Commands

Run default docker production environment
```
npm run start:prod
```
#### Deployment
When you want to deploy, be sure to use the correct docker-compose file. Multible compose files are available for diffrent deployment envirnments:
```
docker-compose.yml          # default deployment (can be used as template for other needed deployment compose files)
docker-compose.zion.yml     # mr. pixel zion envirnment, supports the specific mr pixel portainer envirnemtn on zion server with traefik support
```

### All Commands
```
/mpXappointment
├── /api
│   └── npm run
│       ├── start (starts with node)
│       └── dev   (starts with nodemon)
├── /frontend
│   └── npm run
│       ├── serve (starts dev server)
│       └── build (builds dist/)
├── /slack
│   └── npm run
│       ├── start (starts with node)
│       └── dev   (starts with nodemon)
└── npm run
    ├── start:prod           (starts the whole project in docker enviroment)
    ├── npm run dev:api      (starts api in dev mode)
    ├── npm run dev:slack    (starts slack app in dev mode)
    └── npm run dev:frontend (starts frontend in dev mode)
```

## Project Structure
### Files
```
mpXappointment
├── api
│   ├── src
│   ├── package.json
│   ├── .env.api
│   ├── Dockerfile
│   ├── settings.db (created on start and contains every config and user)
│   └── utils
│       └── defaultConfigs.js (the default configs that gets loaded on build)
├── frontend
│   ├── src
│   ├── package.json
│   ├── .env.frontend
│   └── Dockerfile
├── slack
│   ├── src
│   ├── package.json
│   ├── .env.slack
│   └── Dockerfile
├── docker-compose.yml (production/deploy)
├── docker-compose.zion.yml (production/deploy for mr. pixel zion enviroment)
├── .env (production/deploy)
├── package.json
└── README.md
```
### Database
| Tables      |     |       |          |       |                 |      |
|-------------|-----|-------|----------|-------|-----------------|------|
| **workers** | id  | link  | username | email | profile_picture | role |
| **config**  | key | value |          |       |                 |      |

| Default config |          |                |             |             |                  |            |           |
|----------------|----------|----------------|-------------|-------------|------------------|------------|-----------|
| key            | timeSpan | weekendDisable | futureLimit | lunchBreak  | durations        | workday    | futureMin |
| value          | 30       | true           | 30          | 12:00-13:00 | [15, 30, 45, 60] | 8:00-17:00 | 1         |

### API routes
| **HTTP Method** | **Endpoint**              | **Controller**                         | **Middleware**           | **Description**                                     | Admin |
|-----------------|---------------------------|----------------------------------------|--------------------------|-----------------------------------------------------|-------|
| GET             | `/config/get`             | `configController.getConfig`           | None                     | Get a specific configuration (not currently needed) |       |
| GET             | `/config/list`            | `configController.listConfigs`         | None                     | List all configurations                             |       |
| POST            | `/edit/worker/create`     | `editController.createWorker`          | `multer.memoryStorage()` | Create a new worker with file upload                | x     |
| DELETE          | `/edit/worker/delete/:id` | `editController.deleteWorker`          | None                     | Delete a worker by ID                               | x     |
| POST            | `/edit/config`            | `editController.updateConfigs`         | None                     | Update configurations                               | x     |
| POST            | `/edit/import`            | `databaseController.importDb`          | `multer.memoryStorage()` | Replace `settings.db` with uploaded file            | x     |
| POST            | `/edit/reset`             | `databaseController.factoryReset`      | None                     | Perform a factory reset                             | x     |
| GET             | `/edit/export`            | `databaseController.exportDb`          | None                     | Export the database                                 | x     |
| GET             | `/fetch/workers`          | `workersController.getWorkers`         | None                     | Get all workers                                     |       |
| GET             | `/fetch/worker/:link`     | `workersController.getWorkerByLink`    | None                     | Get a specific worker by their unique link          |       |
| GET             | `/fetch/pfp/:id`          | `workersController.getWorkerPfp`       | None                     | Get a worker's profile picture by their ID          |       |
| GET             | `/fetch/calendar`         | `calendarController.getAppointments`   | None                     | Get appointments                                    |       |
| POST            | `/request/appointment`    | `calendarController.addAppointment`    | None                     | Add a new appointment                               |       |
| DELETE          | `/request/cancel`         | `calendarController.cancelAppointment` | None                     | Cancel an appointment                               |       |

 
![mpXappointment drawio (1)](https://github.com/user-attachments/assets/35b23241-1f80-421f-86fd-8009aade695b)

## Customization

### Email Templates
doc coming soon
