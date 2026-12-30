# VPS SETUP — Hostinger KVM-1 → Production (EduSkillVision)

Target: Ubuntu 24.04 · Docker Compose (app + postgres + redis + caddy) · Cloudflare CDN/WAF ·
R2 (assets + backups) · Resend (email) · Razorpay · GitHub Actions deploy.

## 0. Prerequisites checklist
- [ ] Domain DNS access (eduskillvision.com)
- [ ] GitHub private repo `esv-platform` + deploy key/SSH secret
- [ ] Cloudflare account (site add karne ka access)
- [ ] Cloudflare R2: buckets `esv-private`, `esv-public`, `esv-backups` + API token (R2 full)
- [ ] Resend account + domain verify access (SPF/DKIM/DMARC)
- [ ] Razorpay account (test keys abhi, live KYC baad me)
- [ ] Hostinger VPS KVM-1 (Ubuntu 24.04), root access
- [ ] Fast2SMS account (WhatsApp Meta portfolio verify hone ka process pending — ADR-027)

## 1. Hostinger panel
1. VPS → Ubuntu 24.04 install/reinstall.
2. SSH keys section me apni public key add karo (root + deploy user baad me).
3. Hostinger firewall: sirf 22, 80, 443 allow.
4. IP note karo: `<VPS_IP>`.

## 2. First login + hardening
```bash
ssh root@<VPS_IP>
hostnamectl set-hostname esv-server
apt update && apt -y upgrade

adduser deploy
usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh && chmod 700 /home/deploy/.ssh

sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable

# swap (4GB RAM safety net)
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```
Ab root login band karke `ssh deploy@<VPS_IP>` use karo.

## 3. Docker + tools
```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker deploy
newgrp docker

sudo apt -y install git unzip awscli
aws configure   # R2 keys, region: auto, output: json
```

## 4. Cloudflare DNS
- Site add karo → nameservers point karo.
- Records (shuru me **proxy OFF / grey cloud**):
  - `A  eduskillvision.com      <VPS_IP>`
  - `A  www.eduskillvision.com  <VPS_IP>`
  - `A  assets.eduskillvision.com  <VPS_IP>`  (sirf LE cert issue hone tak; baad me R2 custom domain se replace)
- SSL/TLS mode: **Full (strict)** cert issue hone ke BAAD on karo; pehle "Full".

## 5. R2 setup
1. Buckets: `esv-private` (default private), `esv-public`, `esv-backups` (versioning ON, lifecycle: 35d).
2. `esv-public` → Settings → Custom domain: `assets.eduskillvision.com` (Cloudflare auto CNAME).
   DNS se step 4 wala A record hata dena jab custom domain live ho.
3. API token: R2 admin scope → keys `.env.production` me.

## 6. Resend DNS (email deliverability)
Resend dashboard → domain add `eduskillvision.com` → diye gaye SPF/DKIM records Cloudflare me add karo
(proxy OFF on these TXT/CNAME) → DMARC: `TXT _dmarc  v=DMARC1; p=none; rua=mailto:info@eduskillvision.com`.

## 7. Razorpay
- Test mode keys abhi; live mode KYC (Pvt Ltd + MSME docs) baad me.
- Webhooks: `https://eduskillvision.com/api/webhooks/razorpay`, event `payment.captured`, secret → `RAZORPAY_WEBHOOK_SECRET`.

## 8. Repo + env
```bash
sudo mkdir -p /opt && sudo chown deploy:deploy /opt
git clone git@github.com:<YOUR_ORG>/esv-platform.git /opt/esv-platform
cd /opt/esv-platform
cp .env.example .env.production   # phir prod values bharein:
```
```bash
NODE_ENV=production
APP_URL=https://eduskillvision.com
AUTH_SECRET=<openssl rand -hex 32>
DATABASE_URL=postgresql://esv:<STRONG_PASS>@postgres:5432/esv?schema=public
POSTGRES_USER=esv
POSTGRES_PASSWORD=<STRONG_PASS>
POSTGRES_DB=esv
REDIS_URL=redis://redis:6379
WORKER_CONCURRENCY=2          # KVM-1 tuning
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET=esv-private
R2_BUCKET_PUBLIC=esv-public
R2_PUBLIC_URL=https://assets.eduskillvision.com
R2_ENDPOINT=https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com
R2_BACKUP_BUCKET=esv-backups
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
RESEND_API_KEY=...
EMAIL_FROM="EduSkillVision <no-reply@eduskillvision.com>"
FAST2SMS_API_KEY=             # Meta portfolio verify hone tak khali (WhatsApp SKIPPED logs normal hain)
SENTRY_DSN=...
NEXT_PUBLIC_SENTRY_DSN=...
```

## 9. Prod compose tweaks (KVM-1)
`docker-compose.prod.yml` me postgres service me ye add karo:
```yaml
    ports:
      - "127.0.0.1:5432:5432"     # sirf localhost — tunnel/seed/admin tasks ke liye
    command: postgres -c shared_buffers=512MB -c max_connections=60 -c effective_cache_size=1GB -c work_mem=8MB
```
`Caddyfile`:
```
eduskillvision.com, www.eduskillvision.com {
	reverse_proxy app:3000
}
```

## 10. First deploy (manual)
```bash
cd /opt/esv-platform
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
docker run --rm --env-file .env.production -v $PWD/prisma:/prisma:ro \
  --entrypoint prisma prisma/prisma:6 migrate deploy --schema /prisma/schema.prisma
curl -I http://127.0.0.1:3000/api/health     # container ke andar se ya host par: 
docker compose --env-file .env.production -f docker-compose.prod.yml exec app wget -qO- http://localhost:3000/api/health
```
Caddy LE cert auto-issue hoga (DNS-only mode me). Cert ban jane par Cloudflare proxy ON + mode Full (strict).

**Seed (local machine se tunnel karke):**
```bash
ssh -L 5433:127.0.0.1:5432 deploy@<VPS_IP>
# local repo me:
DATABASE_URL="postgresql://esv:<PASS>@localhost:5433/esv" npx prisma db seed
```

## 11. CI/CD + crons + monitoring
- GitHub repo secrets: `VPS_HOST`, `VPS_USER=deploy`, `VPS_SSH_KEY`. Push on main → auto deploy (workflow already hai).
- VPS crons (`crontab -e` as deploy):
```
0 2 * * *  /opt/esv-platform/scripts/backup.sh >> /var/log/esv-backup.log 2>&1
30 3 * * 0 /opt/esv-platform/scripts/restore-drill.sh >> /var/log/esv-backup.log 2>&1
```
- Uptime: Better Stack/UptimeRobot → `https://eduskillvision.com/api/health` (60s).
- Sentry release: deploy workflow me `SENTRY_RELEASE=sha-<github.sha>` env pass karo (optional).

## 12. KVM-1 scaling triggers (jab ye dikhe → KVM-2)
- `free -h` me swap persistent use > 200MB
- BullMQ queue lag (outbox events > 50 pending)
- PDF issue time > 8s p95
Upgrade path: Hostinger panel se KVM-2 resize (same IP option) → compose up; DB/data intact (volumes).

## 13. Restore runbook (emergency)
1. `docker compose -f docker-compose.prod.yml stop app`
2. R2 se latest dump: `aws --endpoint-url $R2_ENDPOINT s3 cp s3://esv-backups/db/<file>.gz /tmp/`
3. `gunzip` + `docker exec -i esv-prod-postgres pg_restore -U esv -d esv --clean --no-owner < /tmp/dump`
4. `up -d app`, `/api/health` + counts verify.
Full VPS loss: naya KVM-1 → section 2–10 repeat → R2 backups se restore. Certs/media R2 par safe rehte hain.