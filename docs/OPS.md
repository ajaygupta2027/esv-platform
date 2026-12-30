# OPS.md

- Local dev ports: 5433 (Postgres), 6380 (Redis) isolated from existing containers.
- Production: internal Docker network only, Caddy reverse proxy, nightly R2 backups.

## Backups & restore
- Nightly 02:00 IST: scripts/backup.sh → R2 esv-backups/db/ (gzip pg_dump -Fc)
- Weekly Sun 03:30: scripts/restore-drill.sh → temp container restore + counts → R2 drills/
- Manual restore runbook:
  1. app band: docker compose -f docker-compose.prod.yml stop app
  2. backup download + gunzip
  3. docker exec -i esv-prod-postgres pg_restore -U $POSTGRES_USER -d $POSTGRES_DB --clean --no-owner < dump
  4. app start, /api/health check, counts verify
- Full VPS loss: naya VPS → OPS setup steps → R2 se latest dump restore → certs/media R2 par already safe.


<!-- bash
chmod +x scripts/*.sh
crontab -e:
0 2 * * *  /opt/esv-platform/scripts/backup.sh >> /var/log/esv-backup.log 2>&1
30 3 * * 0 /opt/esv-platform/scripts/restore-drill.sh >> /var/log/esv-backup.log 2>&1

VPS par one-time: apt install -y awscli ya awscli v2 binary; aws configure me R2 credentials (same keys) + endpoint env script se aata hai. -->
## Monitoring
- Better Stack/UptimeRobot: https://<domain>/api/health par 60s ping
- Sentry: server+client+edge configs; release tracking deploy workflow me SENTRY_RELEASE env se
## Workers
- Single container me outbox + cron workers (instrumentation.ts). Multi-container scale par
  WORKER_ONLY=1 env se web se workers alag karna (code ready, flag abhi add nahi).