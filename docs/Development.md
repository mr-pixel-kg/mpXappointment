# Development




## Docker

```

```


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


### Staging

### Production