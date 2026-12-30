#!/usr/bin/env bash
set -euo pipefail
# Weekly restore drill: latest backup download → temp postgres → restore → row counts → report R2 par
set -a; source /opt/esv-platform/.env.production; set +a
STAMP=$(date +%F-%H%M)

LATEST=$(aws --endpoint-url "$R2_ENDPOINT" s3api list-objects-v2 --bucket "$R2_BACKUP_BUCKET" --prefix db/ \
  --query 'sort_by(Contents,&LastModified)[-1].Key' --output text)
aws --endpoint-url "$R2_ENDPOINT" s3 cp "s3://$R2_BACKUP_BUCKET/$LATEST" /tmp/drill.dump.gz
gunzip -f /tmp/drill.dump.gz

docker rm -f esv-drill-pg >/dev/null 2>&1 || true
docker run -d --name esv-drill-pg -e POSTGRES_PASSWORD=drill postgres:16-alpine >/dev/null
for i in $(seq 1 30); do docker exec esv-drill-pg pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done

docker exec esv-drill-pg psql -U postgres -c "CREATE DATABASE drill;" >/dev/null
docker exec -i esv-drill-pg pg_restore -U postgres -d drill --no-owner --clean < /tmp/drill.dump

COUNTS=$(docker exec esv-drill-pg psql -U postgres -d drill -tAc \
  "SELECT 'users='||(SELECT count(*) FROM \"User\")||' franchises='||(SELECT count(*) FROM \"Franchise\")||' certificates='||(SELECT count(*) FROM \"Certificate\")||' wallet_txns='||(SELECT count(*) FROM \"WalletTransaction\")")
docker rm -f esv-drill-pg >/dev/null

echo "$COUNTS" | aws --endpoint-url "$R2_ENDPOINT" s3 cp - "s3://$R2_BACKUP_BUCKET/drills/drill-${STAMP}.txt"
echo "[restore-drill] ok $STAMP → $COUNTS"