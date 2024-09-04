# mpXappointment (not official) (readme/doc outdated)

## Todo
admin login/auth system
email system

## Overview
- [Overview](#overview)
- [Project Structure](#project-structure)
- [Setup](#setup)

## Project Structure
```
mpXappointment
├── api
│   ├── src
│   ├── package.json
│   ├── api.env
│   └── Dockerfile
├── frontend
│   ├── src
│   ├── package.json
│   ├── frontend.env
│   └── Dockerfile
├── docker-compose.yml (production/deploy)
├── .env (production/deploy)
├── package.json
└── README.md
```
## Setup
### Commands
Install all dependencies needed for frontend and api
```
npm run setup
```
Run in production mode (Full Docker setup)
```
npm run start:prod
```
#### For development
Run api in development mode
```
npm run dev:api
```
Run frontend in development mode
```
npm run dev:api
```
### All Commands
```
/mpXappointment
├── /api
├── npm run
│   ├── start (starts with node)
│   └── dev   (starts with nodemon)
├── /frontend
│   └── npm run
│       ├── serve (starts dev server)
│       └── build (builds dist/)
└── npm run
    ├── start:prod           (starts the whole project in docker enviroment)
    ├── npm run dev:api      (starts api in dev mode)
    └── npm run dev:frontend (starts frontend in dev mode)
```

