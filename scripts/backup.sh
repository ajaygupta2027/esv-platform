#!/usr/bin/env bash
set -euo pipefail
# ESV nightly DB backup → Cloudflare R2 (esv-backups bucket, private)
set -a; source /opt/esv-platform/.env.production; set +a
STAMP=$(date +%F-%H%M)
DUMP=/tmp/esv-${STAMP}.dump

docker exec esv-prod-postgres pg_dump -Fc -U "$POSTGRES_USER" "$POSTGRES_DB" > "$DUMP"
gzip -f "$DUMP"
aws --endpoint-url "$R2_ENDPOINT" s3 cp "${DUMP}.gz" "s3://$R2_BACKUP_BUCKET/db/esv-${STAMP}.dump.gz"
rm -f "${DUMP}.gz"
echo "[backup] ok $STAMP"