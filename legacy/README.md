<img style="height: 230px;" src="https://github.com/user-attachments/assets/c21ccf1d-6342-4b91-abef-9844cd198192">

# mpXappointment <img src="https://img.shields.io/badge/Project Status-Beta-brightgreen" align="center"/>
mpXappointment allows customers to conveniently and easily schedule appointments with specific employees through a user friendly online form. With EWS integration that syncs the Outlook calendar via Exchange.
## Overview
- [Links](#links)
- [User Documentation](#user-documentation)
- [Setup](#setup)
    - [Environment setup](#environment-setup)
    - [Development](#development)
        - [Development Commands](#development-commands)
    - [Production](#production)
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
- [API Documentation](https://mpxappointmentback.zion.mr-pixel.de/docs)
- [Meistertask](https://www.meistertask.com/app/project/rlvuCLTQ/mpxappointment)
- [Slack App](https://mr-pixel.slack.com/marketplace/A07N6SR4WKF-mpxappointment)
- [mpXappointment Beta](https://mpxappointment.zion.mr-pixel.de)
- [Postman](https://www.postman.com/sebastian-stepper/workspace/mpxappointment)

## User Documentation


## Setup
commands are always required to be executed in the root directory

### Environment setup
/.env
```
# mpXappointment environment configuration

# mpXappointment API config
BASE_URL=http://localhost:8080          # frontend url
API_URL=http://localhost:3000           # api url that API should be reachable
API_PORT=3000                           # port that API starts at and gets routed to in docker-compose
LOG_LEVEL=                              # debug/silent/normal

# EWS configs
EMAIL=                                  # EWS email to access calendar
PASSWORD=                               # EWS password to access calendar
URL=                                    # EWS server URL

# Brevo config
BREVO_API_KEY=                          # Brevo API key for sending mails to user
BREVO_EMAIL=                            # Brevo email you want to use

# Admin credentials configurations
ADMIN_USERNAME=                         # username for admin login
ADMIN_PASSWORD=                         # password for admin login
JWT_SECRET=                             # JWT secret for token encryption

# mpXappointment frontend config
VUE_APP_API_URL=http://localhost:3000   # API reachable URL that is used in the web to communicate with the API

# mpXappointment Slack config
SLACK_PORT=                             # Port that the Oauth flow register route service is running on
CLIENT_ID=                              # Slack app client ID
CLIENT_SECRET=                          # Slack app client secret
REDIRECT_URI=                           # Oauth flow redirection URL

# Docker environment config
PULL_POLICY=build                       # build/always/never
TZ=Europe/Berlin                        # timezone inside the Docker containers
FRONTEND_PORT=80                        # the port that will be the frontend routed to
DNS_SERVER=1.1.1.1                      # DNS server if domain resolve isn't configured in the Docker environment (use recommended 1.1.1.1 if needed)
```

### Development Commands

To run the entire project in development mode using Docker:
```
npm run start:dev
```

If you prefer to run the API and frontend in standalone mode, use the following commands:

Install all dependencies needed for frontend and API:
```
npm run setup
```

Run API in development mode:
```
npm run dev:api
```

Run frontend in development mode:
```
npm run dev:frontend
```

Run Slack app in development mode:
```
npm run dev:slack
```
### Production Commands

Run default Docker production environment:
```
npm run start:prod
```
### Deployment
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
    ├── npm run dev:frontend (starts frontend in dev mode)
    └── npm run start:dev    (starts the whole project in dev docker enviroment)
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
### Database (old, Please use [new Documentation](https://mpxappointmentback.zion.mr-pixel.de/docs))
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
