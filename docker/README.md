# Docker setup

Run from the repository root.

```sh
docker compose -f docker/docker-compose.yaml up --build
```

Open [localhost on port 3000](http://127.0.0.1:3000/). The image uses Node.js 22, installs from the npm lockfile, compiles TypeScript and serves the public site files. The container listens on port 3000 and Compose publishes it only on the host loopback address.

Run the same command after editing the application to rebuild the image. Stop the container with `docker compose -f docker/docker-compose.yaml down`. Docker is optional. The npm workflow uses the same local server.
