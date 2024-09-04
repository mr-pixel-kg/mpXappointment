# mpXappointment <img src="https://img.shields.io/badge/Project Status-Beta-brightgreen" align="center"/>

## Overview
- [Overview](#overview)
- [Links](#links)
- [Setup](#setup)
- [Project Structure](#project-structure)

## Links
- [Meistertask](https://www.meistertask.com/app/project/rlvuCLTQ/mpxappointment)
- [mpXappointment Beta](https://mpxappointment.zion.mr-pixel.de)



## Project Structure
```
mpXappointment
├── api
│   ├── src
│   ├── package.json
│   ├── .env.api
│   └── Dockerfile
├── frontend
│   ├── src
│   ├── package.json
│   ├── .env.development
│   └── Dockerfile
├── docker-compose.yml (production/deploy)
├── docker-compose.zion.yml (production/deploy for Mr. Pixel zion enviroment)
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

