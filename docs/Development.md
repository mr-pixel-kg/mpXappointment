# Development

Deprecated, look at [Commands.md](Commands.md) for commands and [Architecture.md](Architecture.md) for project overview

Run Nest CLI command:
```
npx @nestjs/cli
```


## Docker

```
docker compose --profile prod up -d
```

```
docker compose --profile infra up -d
```

In the infrastructure profile, all infrastructure containers are available (for development).
You have to start api and web locally using yarn.



### Build API Docker Image

Build API Docker Image
```
docker build -t mpxappointment-api .
```

Run API Docker Image (Standalone)
```
docker run --env-file stack.env -e DATABASE_HOST=host.docker.internal -e MINIO_ENDPOINT=host.docker.internal -p 3000:3000 mpxappointment-api
```


### Build WEB Docker Image with relative api path (<host>/api)

Build WEB Docker Image
```
docker build -t mpxappointment-web .
```

Run WEB Docker Image
```
docker run -p 80:80 mpxappointment-web
```


### Build WEB Docker Image with static api url (set url when building image)

Build WEB Docker Image
```
docker build --build-arg MPXAPPOINTMENT_API_URL="https://api.mpxappointment.app" -t mpxappointment-web .
```

Run WEB Docker Image
```
docker run -p 80:80 mpxappointment-web
```


### Build WEB Docker Image with dynamic api url (set url when starting container in env variable)

Build WEB Docker Image
```
docker build -t mpxappointment-web .
```

Run WEB Docker Image
```
docker run -p 80:80 -e MPXAPPOINTMENT_API_URL="https://api.mpxappointment.app" mpxappointment-web
```