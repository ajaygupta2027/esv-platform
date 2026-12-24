# OPS.md

- Local dev ports: 5433 (Postgres), 6380 (Redis) isolated from existing containers.
- Production: internal Docker network only, Caddy reverse proxy, nightly R2 backups.
